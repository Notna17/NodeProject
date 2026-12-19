import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { defaultConfig, desktopConfig, startFlow } from 'lighthouse';
import { dataRoot, projectRoot, startLocalServer } from './local-server.mjs';

const chromePath =
  process.env.CHROME_PATH ||
  join(
    projectRoot,
    '.local',
    'chrome',
    'chrome',
    'linux-159.0.8154.112',
    'chrome-linux64',
    'chrome',
  );
const password = 'lab5-local-only-password';

async function createUser(baseUrl) {
  const nickname = `l5lh${randomUUID().replaceAll('-', '')}`;
  const registration = await fetch(`${baseUrl}/api/register`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, password, timezone: 'UTC' }),
  });
  if (registration.status !== 201) {
    throw new Error(`Lighthouse fixture registration failed: HTTP ${registration.status}`);
  }
  const { token } = await registration.json();
  for (const name of ['Read', 'Walk', 'Water']) {
    const response = await fetch(`${baseUrl}/api/habits`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: `${name} daily` }),
    });
    if (response.status !== 201) {
      throw new Error(`Lighthouse fixture habit creation failed: HTTP ${response.status}`);
    }
  }
  return nickname;
}

function stepSummary(step) {
  const { lhr } = step;
  const performanceApplicable = Number.isFinite(lhr.audits['first-contentful-paint']?.numericValue);
  const metrics = [
    'first-contentful-paint',
    'largest-contentful-paint',
    'speed-index',
    'total-blocking-time',
    'cumulative-layout-shift',
  ];
  const findings = Object.values(lhr.audits)
    .filter(
      (audit) =>
        audit.score !== null && audit.score < 1 && audit.scoreDisplayMode !== 'notApplicable',
    )
    .map(({ id, title, score, displayValue, numericValue }) => ({
      id,
      title,
      score,
      displayValue,
      numericValue,
    }));
  const scores = Object.fromEntries(
    Object.entries(lhr.categories).map(([name, category]) => [name, category.score]),
  );
  if (!performanceApplicable) scores.performance = null;
  return {
    name: step.name,
    url: lhr.finalDisplayedUrl,
    performanceApplicable,
    scores,
    metrics: Object.fromEntries(metrics.map((id) => [id, lhr.audits[id]?.numericValue ?? null])),
    findings,
  };
}

async function runDevice(server, device, reportDir) {
  const outputDir = join(reportDir, device);
  await mkdir(outputDir, { recursive: true });
  const nickname = await createUser(server.baseUrl);
  const config = device === 'desktop' ? desktopConfig : defaultConfig;
  const viewport =
    device === 'mobile'
      ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true }
      : { width: 1365, height: 900, deviceScaleFactor: 1, isMobile: false };
  const emulation =
    device === 'mobile'
      ? { width: 390, height: 844, deviceScaleFactor: 1, mobile: true, disabled: false }
      : { width: 1365, height: 900, deviceScaleFactor: 1, mobile: false, disabled: false };

  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    const flow = await startFlow(page, {
      name: `DailyHabit ${device}`,
      config,
    });
    const flags = {
      formFactor: device,
      screenEmulation: emulation,
      output: ['html', 'json'],
      logLevel: 'error',
      locale: 'uk',
    };

    await flow.navigate(server.baseUrl, { ...flags, name: 'Стартова сторінка' });
    await page.type('#nickname', nickname);
    await page.type('#password', password);
    await Promise.all([
      page.waitForSelector('#habits-view:not([hidden])', { timeout: 10000 }),
      page.click('#auth-submit'),
    ]);
    await page.waitForFunction(
      () => document.querySelector('#habit-count')?.textContent?.includes('3'),
      { timeout: 10000 },
    );
    await flow.snapshot({ ...flags, name: 'Сторінка звичок після входу' });

    const flowResult = await flow.createFlowResult();
    const summaries = flowResult.steps.map(stepSummary);
    await writeFile(join(outputDir, 'flow.html'), await flow.generateReport());
    await writeFile(
      join(outputDir, 'flow.json'),
      JSON.stringify(
        {
          device,
          chromeVersion: execFileSync(chromePath, ['--version'], { encoding: 'utf8' }).trim(),
          lighthouseVersion: '13.9.1',
          steps: summaries,
          raw: flowResult,
        },
        null,
        2,
      ),
    );
    console.log(JSON.stringify({ device, steps: summaries }, null, 2));
    return summaries;
  } finally {
    await browser.close();
  }
}

async function main() {
  const server = await startLocalServer({ runName: `lighthouse-${Date.now()}` });
  const reportDir = join(dataRoot, 'lighthouse', `run-${Date.now()}`);
  try {
    await runDevice(server, 'mobile', reportDir);
    await runDevice(server, 'desktop', reportDir);
  } finally {
    await server.stop();
  }
  console.log(`Raw Lighthouse reports: ${reportDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
