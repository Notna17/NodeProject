import { spawn } from 'node:child_process';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { dataRoot, projectRoot, startLocalServer } from './local-server.mjs';

const k6Path = join(projectRoot, '.local', 'bin', 'k6');
const scriptPath = join(projectRoot, 'scripts', 'performance', 'k6-user-flow.js');
const outputRoot = join(dataRoot, 'k6');
const repetitions = Number(process.env.PERF_REPETITIONS || 5);
const duration = process.env.PERF_DURATION || '2m';
const levels = (process.env.PERF_VUS || '1,5,10').split(',').map(Number);
const profileOnly = process.argv.includes('--profile');

function runK6({ baseUrl, runId, vus, summaryPath, logPath }) {
  return new Promise((resolve, reject) => {
    const args = [
      'run',
      '--quiet',
      '--summary-export',
      summaryPath,
      '--summary-trend-stats',
      'p(50),p(95),p(99),min,max,avg',
      '--vus',
      String(vus),
      '--duration',
      duration,
      scriptPath,
    ];
    const child = spawn(k6Path, args, {
      cwd: projectRoot,
      env: { ...process.env, BASE_URL: baseUrl, RUN_ID: runId },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk) => {
      output += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      output += chunk.toString();
    });
    child.once('error', reject);
    child.once('exit', async (code, signal) => {
      await writeFile(logPath, output);
      if (code !== 0) {
        reject(
          new Error(
            `k6 завершився з code=${code}, signal=${signal}; див. ${logPath}\n${output.slice(-3000)}`,
          ),
        );
      } else {
        resolve(JSON.parse(await readFile(summaryPath, 'utf8')));
      }
    });
  });
}

async function runStage({ server, repetition, vus, outputDir }) {
  const runId = `r${repetition}v${vus}${randomUUID().replaceAll('-', '').slice(0, 10)}`;
  const label = `repeat-${repetition}-vus-${vus}`;
  const summaryPath = join(outputDir, `${label}.json`);
  const logPath = join(outputDir, `${label}.log`);
  console.log(`\nLab 5 k6: repeat ${repetition}, ${vus} VU, ${duration}`);
  const summary = await runK6({
    baseUrl: server.baseUrl,
    runId,
    vus,
    summaryPath,
    logPath,
  });
  const endpointMetrics = [
    'api_register_ms',
    'api_login_ms',
    'api_list_habits_ms',
    'api_create_habit_ms',
    'api_complete_habit_ms',
    'api_delete_habit_ms',
  ];
  console.log(
    JSON.stringify(
      {
        repetition,
        vus,
        requests: summary.metrics.http_reqs.count,
        requestFailureRate: summary.metrics.http_req_failed.value,
        failedChecks: summary.metrics.checks.fails,
        endpoints: Object.fromEntries(endpointMetrics.map((name) => [name, summary.metrics[name]])),
      },
      null,
      2,
    ),
  );
}

async function main() {
  await access(k6Path);
  await mkdir(outputRoot, { recursive: true });
  const runName = profileOnly ? `profile-${Date.now()}` : `baseline-${Date.now()}`;
  const outputDir = join(outputRoot, runName);
  await mkdir(outputDir, { recursive: true });

  const repeatCount = profileOnly ? 1 : repetitions;
  const vusLevels = profileOnly ? [Number(process.env.PERF_PROFILE_VUS || 5)] : levels;
  for (let repetition = 1; repetition <= repeatCount; repetition += 1) {
    const server = await startLocalServer({
      runName: join('k6', runName, `repeat-${repetition}`),
      profile: profileOnly,
    });
    try {
      const host = new URL(server.baseUrl).hostname;
      if (!['127.0.0.1', 'localhost'].includes(host)) {
        throw new Error(`Відхилено не-локальний target: ${server.baseUrl}`);
      }
      for (const vus of vusLevels) {
        await runStage({ server, repetition, vus, outputDir });
      }
    } finally {
      await server.stop();
    }
  }

  console.log(`\nRaw k6 summaries and logs: ${outputDir}`);
  if (profileOnly) console.log(`CPU profiles: ${join(outputDir, 'repeat-1', 'cpu-profile')}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
