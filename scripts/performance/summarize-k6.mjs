import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';

const runDir = process.argv[2] ? resolve(process.argv[2]) : undefined;
if (!runDir) {
  console.error('Usage: npm run perf:summarize -- <k6-run-directory>');
  process.exitCode = 2;
} else {
  const files = (await readdir(runDir)).filter((name) => /^repeat-\d+-vus-\d+\.json$/.test(name));
  const observations = [];
  for (const file of files) {
    const match = basename(file).match(/^repeat-(\d+)-vus-(\d+)\.json$/);
    const summary = JSON.parse(await readFile(join(runDir, file), 'utf8'));
    observations.push({
      repetition: Number(match[1]),
      vus: Number(match[2]),
      requests: summary.metrics.http_reqs.count,
      requestsPerSecond: summary.metrics.http_reqs.rate,
      requestFailureRate: summary.metrics.http_req_failed.value,
      failedChecks: summary.metrics.checks.fails,
      endpoints: Object.fromEntries(
        Object.entries(summary.metrics)
          .filter(([name]) => name.startsWith('api_') && name.endsWith('_ms'))
          .map(([name, metric]) => [name, metric]),
      ),
    });
  }

  const groups = [...new Set(observations.map((observation) => observation.vus))].sort(
    (left, right) => left - right,
  );
  const median = (values) => {
    const sorted = [...values].sort((left, right) => left - right);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  };
  const spread = (values) => ({
    median: median(values),
    min: Math.min(...values),
    max: Math.max(...values),
  });
  const summary = {
    source: runDir,
    runs: observations.length,
    byVus: groups.map((vus) => {
      const runs = observations
        .filter((observation) => observation.vus === vus)
        .sort((left, right) => left.repetition - right.repetition);
      const endpointNames = [...new Set(runs.flatMap((run) => Object.keys(run.endpoints)))].sort();
      return {
        vus,
        repeats: runs.length,
        requestsPerSecond: spread(runs.map((run) => run.requestsPerSecond)),
        requestFailureRate: spread(runs.map((run) => run.requestFailureRate)),
        failedChecks: runs.reduce((total, run) => total + run.failedChecks, 0),
        endpoints: Object.fromEntries(
          endpointNames.map((name) => [
            name,
            Object.fromEntries(
              ['p(50)', 'p(95)', 'p(99)'].map((percentile) => [
                percentile,
                {
                  ...spread(
                    runs.map((run) => run.endpoints[name]?.[percentile]).filter(Number.isFinite),
                  ),
                  perRepeat: runs.map((run) => ({
                    repetition: run.repetition,
                    value: run.endpoints[name]?.[percentile] ?? null,
                  })),
                },
              ]),
            ),
          ]),
        ),
      };
    }),
    perRun: observations,
  };
  const outputPath = join(runDir, 'aggregate.json');
  await writeFile(outputPath, JSON.stringify(summary, null, 2));
  console.log(JSON.stringify(summary.byVus, null, 2));
  console.log(`Aggregate summary: ${outputPath}`);
}
