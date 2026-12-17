import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { extname, resolve } from 'node:path';

export function databasePath(): string {
  if (existsSync('.env')) process.loadEnvFile('.env');
  const configured = process.env.DATABASE_PATH;
  if (!configured) throw new Error('Вкажіть DATABASE_PATH у середовищі або .env.');
  const branch =
    process.env.DATABASE_BRANCH ||
    process.env.RENDER_GIT_BRANCH ||
    process.env.GITHUB_HEAD_REF ||
    process.env.GITHUB_REF_NAME ||
    execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
      encoding: 'utf8',
    }).trim();
  const suffix = createHash('sha256').update(branch).digest('hex').slice(0, 12);
  const path = resolve(configured);
  const extension = extname(path);
  return `${path.slice(0, path.length - extension.length)}-${suffix}${extension}`;
}
