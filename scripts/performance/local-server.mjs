import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import net from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const dataRoot = join(projectRoot, '.local', 'lab5');

async function freePort() {
  const server = net.createServer();
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : undefined;
  await new Promise((resolveClose, reject) =>
    server.close((error) => (error ? reject(error) : resolveClose())),
  );
  if (!port) throw new Error('Не вдалося вибрати локальний порт.');
  return port;
}

export async function startLocalServer({ runName, profile = false }) {
  const runDir = join(dataRoot, runName);
  const profileDir = join(runDir, 'cpu-profile');
  await mkdir(profileDir, { recursive: true });

  const branch = `lab5-${randomUUID().replaceAll('-', '')}`;
  const baseDbPath = join(runDir, 'dailyhabit.sqlite');
  const suffix = createHash('sha256').update(branch).digest('hex').slice(0, 12);
  const ext = '.sqlite';
  const dbPath = `${baseDbPath.slice(0, -ext.length)}-${suffix}${ext}`;
  const port = await freePort();
  const env = {
    ...process.env,
    DATABASE_PATH: baseDbPath,
    DATABASE_BRANCH: branch,
    PORT: String(port),
  };
  delete env.RENDER;
  const nodeArgs = profile
    ? [
        '--cpu-prof',
        `--cpu-prof-dir=${profileDir}`,
        '--import',
        join(projectRoot, 'scripts', 'performance', 'profile-exit-handler.mjs'),
      ]
    : [];
  nodeArgs.push(join(projectRoot, 'dist', 'index.js'));

  const child = spawn(process.execPath, nodeArgs, {
    cwd: projectRoot,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let diagnostics = '';
  const collect = (chunk) => {
    diagnostics = `${diagnostics}${chunk.toString()}`.slice(-12000);
  };
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`Локальний сервер завершився (${child.exitCode}).\n${diagnostics}`);
    }
    try {
      const response = await fetch(`${baseUrl}/`);
      if (response.ok) break;
    } catch {
      // Startup is still in progress.
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 100));
  }
  try {
    const response = await fetch(`${baseUrl}/`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    child.kill('SIGTERM');
    throw new Error(`Локальний сервер не готовий: ${error.message}\n${diagnostics}`);
  }

  return {
    baseUrl,
    dbPath,
    profileDir,
    runDir,
    async stop() {
      if (child.exitCode !== null) return;
      child.kill('SIGINT');
      await Promise.race([
        new Promise((resolveExit) => child.once('exit', resolveExit)),
        new Promise((resolveTimeout) => setTimeout(resolveTimeout, 5000)),
      ]);
      if (child.exitCode === null) child.kill('SIGKILL');
    },
  };
}
