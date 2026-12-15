import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { AppError, RequestContext, User } from '../logic/types';

const secret = randomBytes(32);
const sign = (value: string) => createHmac('sha256', secret).update(value).digest('base64url');

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex')}`;
}

export function verifyPassword(password: string, hash: string): boolean {
  const [salt, value] = hash.split(':');
  if (!salt || !value) return false;
  const expected = Buffer.from(value, 'hex');
  const actual = scryptSync(password, Buffer.from(salt, 'hex'), 64);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function issueToken(user: User): string {
  const payload = Buffer.from(String(user.id)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function authenticate(context: RequestContext, header?: string): User {
  const [payload, signature, extra] = (header?.startsWith('Bearer ') ? header.slice(7) : '').split(
    '.',
  );
  if (!payload || !signature || extra) throw new AppError(401, 'Необхідно увійти.');
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    throw new AppError(401, 'Необхідно увійти.');
  const user = context.store.findUserById(
    context,
    Number(Buffer.from(payload, 'base64url').toString()),
  );
  if (!user) throw new AppError(401, 'Необхідно увійти.');
  return user;
}
