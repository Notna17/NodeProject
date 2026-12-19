import { mkdir, writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { dataRoot } from './local-server.mjs';

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Usage: npm run perf:db -- <path-to-local-sqlite>');
  process.exitCode = 2;
} else {
  const dbPath = resolve(inputPath);
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const userCount = Number(db.prepare('SELECT COUNT(*) AS count FROM users').get().count);
    const habitCount = Number(db.prepare('SELECT COUNT(*) AS count FROM habits').get().count);
    const sampleUser = db.prepare('SELECT id, nickname FROM users ORDER BY id LIMIT 1').get();
    const statements = [
      {
        name: 'users.findByNickname',
        sql: 'SELECT id, nickname, password_hash, timezone FROM users WHERE nickname = ?',
        params: [sampleUser?.nickname ?? '__lab5_missing_user__'],
        measure: true,
      },
      {
        name: 'users.findById',
        sql: 'SELECT id, nickname, password_hash, timezone FROM users WHERE id = ?',
        params: [sampleUser?.id ?? -1],
        measure: true,
      },
      {
        name: 'habits.clearFutureCompletionDates',
        sql: 'UPDATE habits SET last_completion = NULL WHERE user_id = ? AND last_completion > ?',
        params: [sampleUser?.id ?? -1, new Date().toISOString().slice(0, 10)],
      },
      {
        name: 'habits.listByOwner',
        sql: 'SELECT id, user_id, name, last_completion FROM habits WHERE user_id = ? ORDER BY last_completion ASC, id ASC',
        params: [sampleUser?.id ?? -1],
        measure: true,
      },
      {
        name: 'habits.complete',
        sql: 'UPDATE habits SET last_completion = ? WHERE user_id = ? AND id = ? AND (last_completion IS NULL OR last_completion <> ?)',
        params: [
          new Date().toISOString().slice(0, 10),
          sampleUser?.id ?? -1,
          -1,
          new Date().toISOString().slice(0, 10),
        ],
      },
      {
        name: 'habits.delete',
        sql: 'DELETE FROM habits WHERE user_id = ? AND id = ?',
        params: [sampleUser?.id ?? -1, -1],
      },
    ];

    const queryPlans = statements.map(({ name, sql, params }) => ({
      name,
      sql,
      plan: db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...params),
    }));
    const executionTimes = statements
      .filter((statement) => statement.measure)
      .map(({ name, sql, params }) => {
        const query = db.prepare(sql);
        const samplesMs = [];
        for (let index = 0; index < 250; index += 1) {
          const start = performance.now();
          query.all(...params);
          samplesMs.push(performance.now() - start);
        }
        samplesMs.sort((left, right) => left - right);
        return {
          name,
          unit: 'ms',
          samples: samplesMs.length,
          p50: samplesMs[Math.floor(samplesMs.length * 0.5)],
          p95: samplesMs[Math.floor(samplesMs.length * 0.95)],
          p99: samplesMs[Math.floor(samplesMs.length * 0.99)],
          min: samplesMs[0],
          max: samplesMs.at(-1),
        };
      });

    const report = {
      database: dbPath,
      rows: { users: userCount, habits: habitCount },
      indexes: db.prepare("PRAGMA index_list('habits')").all(),
      queryPlans,
      executionTimes,
      note: 'SELECT timings are local 250-sample microbenchmarks against this temporary DB, not HTTP latencies.',
    };
    const outputPath = join(dataRoot, 'db-analysis', `${Date.now()}.json`);
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    console.log(`Raw DB analysis: ${outputPath}`);
  } finally {
    db.close();
  }
}
