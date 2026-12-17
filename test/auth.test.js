const assert = require('node:assert/strict');
const { scryptSync } = require('node:crypto');
const test = require('node:test');

const { authenticate, hashPassword, issueToken, verifyPassword } = require('../dist/backend/auth');
const { AppError } = require('../dist/backend/logic/types');

const logger = {
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
  fatal() {},
};

function storeWithUser(user) {
  return {
    findUser: () => user,
    findUserById: (_context, id) => (id === user?.id ? user : undefined),
  };
}

function context(user) {
  return { requestId: 'auth-test', log: logger, store: storeWithUser(user) };
}

test('hashPassword and verifyPassword accept the matching password', () => {
  const hash = hashPassword('secret');
  assert.match(hash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
  assert.equal(verifyPassword('secret', hash), true);
  assert.equal(verifyPassword('wrong password', hash), false);
  assert.equal(verifyPassword('secret', `${hash}:extra`), false);
});

test('verifyPassword rejects invalid salt independently of a matching digest', () => {
  const salt = 'ab'.repeat(16);
  const invalidSalts = [
    salt.slice(0, -2),
    `${salt}00`,
    `g${salt}`,
    `${salt}g`,
    `A${salt.slice(1)}`,
  ];

  for (const invalidSalt of invalidSalts) {
    // Even if hex decoding accepts or truncates the salt, its digest must not authenticate.
    const digest = scryptSync('secret', Buffer.from(invalidSalt, 'hex'), 64).toString('hex');
    assert.equal(verifyPassword('secret', `${invalidSalt}:${digest}`), false, invalidSalt);
  }
});

test('verifyPassword rejects invalid digest independently of a valid salt', () => {
  const [salt, digest] = hashPassword('secret').split(':');
  const invalidDigests = [
    digest.slice(0, -2),
    `${digest}00`,
    `${digest}0`,
    `${digest}g`,
    `g${digest}`,
    `A${digest.slice(1)}`,
  ];

  for (const invalidDigest of invalidDigests) {
    assert.equal(verifyPassword('secret', `${salt}:${invalidDigest}`), false, invalidDigest);
  }
});

test('verifyPassword rejects malformed hashes', () => {
  assert.equal(verifyPassword('secret', ''), false);
  assert.equal(verifyPassword('secret', 'salt-only'), false);
  assert.equal(verifyPassword('secret', ':value'), false);
  assert.equal(verifyPassword('secret', 'salt:'), false);
  assert.equal(
    verifyPassword('secret', 'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz:' + '0'.repeat(128)),
    false,
  );
  assert.equal(verifyPassword('secret', '0'.repeat(32) + ':' + 'zz'), false);
});

test('issueToken and authenticate accept a valid signed bearer token', () => {
  const user = { id: 7, nickname: 'alice', password_hash: 'hash', timezone: 'UTC' };
  const ctx = context(user);
  const token = issueToken(user);

  assert.equal(authenticate(ctx, `Bearer ${token}`).id, user.id);
});

test('authenticate rejects missing or malformed authorization headers', () => {
  const user = { id: 7, nickname: 'alice', password_hash: 'hash', timezone: 'UTC' };
  const ctx = context(user);
  const token = issueToken(user);

  for (const header of [
    undefined,
    '',
    'Basic abc',
    `Basic  ${token}`,
    'Bearer',
    'Bearer abc',
    `Bearer ${token}.extra`,
  ]) {
    assert.throws(
      () => authenticate(ctx, header),
      (error) =>
        error instanceof AppError &&
        error.statusCode === 401 &&
        error.message === 'Необхідно увійти.',
    );
  }
});

test('authenticate rejects a tampered signature', () => {
  const user = { id: 7, nickname: 'alice', password_hash: 'hash', timezone: 'UTC' };
  const ctx = context(user);
  const token = issueToken(user);
  const [payload] = token.split('.');

  assert.throws(
    () => authenticate(ctx, `Bearer ${payload}.invalid`),
    (error) =>
      error instanceof AppError &&
      error.statusCode === 401 &&
      error.message === 'Необхідно увійти.',
  );
});

test('authenticate rejects a validly signed token for a missing user', () => {
  const ctx = context(undefined);
  const token = issueToken({ id: 99, nickname: 'ghost', password_hash: 'hash', timezone: 'UTC' });

  assert.throws(
    () => authenticate(ctx, `Bearer ${token}`),
    (error) =>
      error instanceof AppError &&
      error.statusCode === 401 &&
      error.message === 'Необхідно увійти.',
  );
});
