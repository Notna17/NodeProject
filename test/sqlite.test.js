const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  createIndexes,
  initializeDatabase,
  migrateDatabase,
  openStore,
} = require('../dist/backend/sqlite');

const logger = {
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
  fatal() {},
};

function withTemporaryStore(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'daily-habit-'));
  const databasePath = path.join(directory, 'test.sqlite');
  initializeDatabase(databasePath);
  migrateDatabase(databasePath);
  createIndexes(databasePath);
  const store = openStore(databasePath);
  const context = { requestId: 'sqlite-test', log: logger, store };

  t.after(() => {
    store.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });

  return { store, context, directory, databasePath };
}

test('database setup initializes the store and isolates owner data', (t) => {
  const { store, context } = withTemporaryStore(t);
  const alice = store.createUser(context, 'alice', 'alice-hash', 'UTC');
  const bob = store.createUser(context, 'bob', 'bob-hash', 'UTC');

  assert.equal(store.findUser(context, 'alice').id, alice.id);
  assert.equal(store.findUser(context, 'missing'), undefined);
  assert.equal(store.findUserById(context, bob.id).nickname, 'bob');

  store.createHabit(context, alice.id, 'Drink water');
  store.createHabit(context, bob.id, 'Read');

  assert.deepEqual(
    store.listHabits(context, alice.id, '2026-12-15').map((habit) => habit.name),
    ['Drink water'],
  );
  assert.deepEqual(
    store.listHabits(context, bob.id, '2026-12-15').map((habit) => habit.name),
    ['Read'],
  );
  assert.equal(store.deleteHabit(context, bob.id, 1), false);
});

test('completeHabit is owner-scoped and cannot be repeated on the same date', (t) => {
  const { store, context } = withTemporaryStore(t);
  const alice = store.createUser(context, 'alice', 'alice-hash', 'UTC');
  const bob = store.createUser(context, 'bob', 'bob-hash', 'UTC');
  store.createHabit(context, alice.id, 'Stretch');
  const [habit] = store.listHabits(context, alice.id, '2026-12-15');

  assert.equal(store.completeHabit(context, bob.id, habit.id, '2026-12-15'), false);
  assert.equal(store.completeHabit(context, alice.id, habit.id, '2026-12-15'), true);
  assert.equal(store.completeHabit(context, alice.id, habit.id, '2026-12-15'), false);

  const [completed] = store.listHabits(context, alice.id, '2026-12-15');
  assert.equal(completed.last_completion, '2026-12-15');
});

test('future completion dates are cleared and the habit becomes available', (t) => {
  const { store, context } = withTemporaryStore(t);
  const alice = store.createUser(context, 'alice', 'alice-hash', 'UTC');
  store.createHabit(context, alice.id, 'Stretch');
  const [habit] = store.listHabits(context, alice.id, '2026-12-15');

  assert.equal(store.completeHabit(context, alice.id, habit.id, '2026-12-16'), true);
  const [beforeCleanup] = store.listHabits(context, alice.id, '2026-12-16');
  assert.equal(beforeCleanup.last_completion, '2026-12-16');

  const [cleaned] = store.listHabits(context, alice.id, '2026-12-15');
  assert.equal(cleaned.last_completion, null);
});

test('openStore fails first when the database file is missing', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'daily-habit-missing-'));
  const databasePath = path.join(directory, 'missing.sqlite');
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));

  assert.throws(() => openStore(databasePath), /Файл бази відсутній/);
});
