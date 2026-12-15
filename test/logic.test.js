const assert = require('node:assert/strict');
const test = require('node:test');

const { AppError } = require('../dist/backend/logic/types');
const { createHabit, listHabits, login, register, today } = require('../dist/backend/logic');
const { hashPassword } = require('../dist/backend/auth');

const logger = {
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
  fatal() {},
};

function fakeStore(overrides = {}) {
  return {
    findUser: () => undefined,
    findUserById: () => undefined,
    createUser: (_context, nickname, passwordHash, timezone) => ({
      id: 1,
      nickname,
      password_hash: passwordHash,
      timezone,
    }),
    listHabits: () => [],
    createHabit() {},
    completeHabit: () => false,
    deleteHabit: () => false,
    ...overrides,
  };
}

function context(store) {
  return { requestId: 'logic-test', log: logger, store };
}

test('register validates fields and timezone and creates a user', () => {
  const store = fakeStore();
  const ctx = context(store);

  const token = register(ctx, { nickname: ' alice ', password: 'secret', timezone: 'UTC' });
  assert.equal(typeof token, 'string');
  assert.equal(token.split('.').length, 2);

  assert.throws(
    () => register(ctx, { nickname: '', password: 'secret', timezone: 'UTC' }),
    (error) => error instanceof AppError && error.statusCode === 400,
  );
  assert.throws(
    () => register(ctx, { nickname: 'alice', password: '', timezone: 'UTC' }),
    (error) => error instanceof AppError && error.statusCode === 400,
  );
  assert.throws(
    () => register(ctx, { nickname: 'alice', password: 'secret', timezone: 'Mars/Base' }),
    (error) => error instanceof AppError && error.statusCode === 400,
  );
});

test('register rejects an existing nickname', () => {
  const user = { id: 1, nickname: 'alice', password_hash: 'hash', timezone: 'UTC' };
  const ctx = context(fakeStore({ findUser: () => user }));

  assert.throws(
    () => register(ctx, { nickname: 'alice', password: 'secret', timezone: 'UTC' }),
    (error) => error instanceof AppError && error.statusCode === 409,
  );
});

test('login accepts matching credentials and rejects unknown or wrong credentials', () => {
  const passwordHash = hashPassword('secret');
  const user = { id: 1, nickname: 'alice', password_hash: passwordHash, timezone: 'UTC' };
  const ctx = context(fakeStore({ findUser: () => user }));

  assert.equal(typeof login(ctx, { nickname: 'alice', password: 'secret' }), 'string');
  assert.throws(
    () => login(ctx, { nickname: 'alice', password: 'wrong' }),
    (error) => error instanceof AppError && error.statusCode === 401,
  );

  const missing = context(fakeStore({ findUser: () => undefined }));
  assert.throws(
    () => login(missing, { nickname: 'missing', password: 'secret' }),
    (error) => error instanceof AppError && error.statusCode === 401,
  );
});

test('today returns an ISO calendar date and listHabits marks today completions', () => {
  const user = { id: 1, nickname: 'alice', password_hash: 'hash', timezone: 'UTC' };
  assert.match(today(user), /^\d{4}-\d{2}-\d{2}$/);

  const date = today(user);
  const store = fakeStore({
    listHabits: (_context, _userId, passedToday) => [
      { id: 1, user_id: 1, name: 'Never done', last_completion: null },
      { id: 2, user_id: 1, name: 'Done today', last_completion: passedToday },
    ],
  });

  const habits = listHabits(context(store), user);
  assert.deepEqual(habits, [
    { id: 1, user_id: 1, name: 'Never done', last_completion: null, completed: false },
    { id: 2, user_id: 1, name: 'Done today', last_completion: date, completed: true },
  ]);
});

test('createHabit validates name and delegates the owner id to the store', () => {
  let created;
  const store = fakeStore({
    createHabit: (_context, userId, name) => {
      created = { userId, name };
    },
  });
  const user = { id: 9, nickname: 'alice', password_hash: 'hash', timezone: 'UTC' };

  createHabit(context(store), user, { name: '  Exercise  ' });
  assert.deepEqual(created, { userId: 9, name: 'Exercise' });

  assert.throws(
    () => createHabit(context(store), user, { name: '' }),
    (error) => error instanceof AppError && error.statusCode === 400,
  );
});
