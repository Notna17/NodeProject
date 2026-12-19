const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { createServer } = require('../dist/backend/api-server');
const {
  createIndexes,
  initializeDatabase,
  migrateDatabase,
  openStore,
} = require('../dist/backend/sqlite');

async function withTemporaryServer(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'daily-habit-api-'));
  const databasePath = path.join(directory, 'test.sqlite');
  initializeDatabase(databasePath);
  migrateDatabase(databasePath);
  createIndexes(databasePath);
  const store = openStore(databasePath);
  const app = createServer(store);

  t.after(async () => {
    await app.close();
    store.close();
    fs.rmSync(directory, { recursive: true, force: true });
  });

  return app;
}

async function register(app, nickname, password = 'secret', timezone = 'UTC') {
  const response = await app.inject({
    method: 'POST',
    url: '/api/register',
    payload: { nickname, password, timezone },
  });
  assert.equal(response.statusCode, 201);
  return response.json().token;
}

test('register, create, list, complete and delete a habit through Fastify and SQLite', async (t) => {
  const app = await withTemporaryServer(t);
  const token = await register(app, 'alice');
  const authorization = `Bearer ${token}`;

  const create = await app.inject({
    method: 'POST',
    url: '/api/habits',
    headers: { authorization },
    payload: { name: 'Drink water' },
  });
  assert.equal(create.statusCode, 201);

  const list = await app.inject({
    method: 'GET',
    url: '/api/habits',
    headers: { authorization },
  });
  assert.equal(list.statusCode, 200);
  const [habit] = list.json().habits;
  assert.equal(habit.name, 'Drink water');
  assert.equal(habit.completed, false);

  const complete = await app.inject({
    method: 'POST',
    url: `/api/habits/${habit.id}/complete`,
    headers: { authorization },
  });
  assert.equal(complete.statusCode, 200);

  const repeated = await app.inject({
    method: 'POST',
    url: `/api/habits/${habit.id}/complete`,
    headers: { authorization },
  });
  assert.equal(repeated.statusCode, 404);

  const remove = await app.inject({
    method: 'DELETE',
    url: `/api/habits/${habit.id}`,
    headers: { authorization },
  });
  assert.equal(remove.statusCode, 204);
});

test('habit lists and mutations are isolated by owner', async (t) => {
  const app = await withTemporaryServer(t);
  const aliceToken = await register(app, 'alice');
  const bobToken = await register(app, 'bob');

  const aliceCreate = await app.inject({
    method: 'POST',
    url: '/api/habits',
    headers: { authorization: `Bearer ${aliceToken}` },
    payload: { name: 'Alice habit' },
  });
  assert.equal(aliceCreate.statusCode, 201);

  const bobCreate = await app.inject({
    method: 'POST',
    url: '/api/habits',
    headers: { authorization: `Bearer ${bobToken}` },
    payload: { name: 'Bob habit' },
  });
  assert.equal(bobCreate.statusCode, 201);

  const aliceList = await app.inject({
    method: 'GET',
    url: '/api/habits',
    headers: { authorization: `Bearer ${aliceToken}` },
  });
  assert.deepEqual(
    aliceList.json().habits.map((habit) => habit.name),
    ['Alice habit'],
  );

  const bobList = await app.inject({
    method: 'GET',
    url: '/api/habits',
    headers: { authorization: `Bearer ${bobToken}` },
  });
  assert.deepEqual(
    bobList.json().habits.map((habit) => habit.name),
    ['Bob habit'],
  );

  const aliceHabitId = aliceList.json().habits[0].id;
  const bobDeleteAliceHabit = await app.inject({
    method: 'DELETE',
    url: `/api/habits/${aliceHabitId}`,
    headers: { authorization: `Bearer ${bobToken}` },
  });
  assert.equal(bobDeleteAliceHabit.statusCode, 404);
});

test('login, auth errors and validation return project JSON contracts', async (t) => {
  const app = await withTemporaryServer(t);
  await register(app, 'alice');

  const login = await app.inject({
    method: 'POST',
    url: '/api/login',
    payload: { nickname: 'alice', password: 'secret' },
  });
  assert.equal(login.statusCode, 200);
  assert.equal(typeof login.json().token, 'string');

  for (const payload of [
    { nickname: 'missing', password: 'wrong' },
    { nickname: 'alice', password: 'wrong' },
  ]) {
    const response = await app.inject({ method: 'POST', url: '/api/login', payload });
    assert.equal(response.statusCode, 401);
    assert.equal(response.json().message, 'Невірний nickname або пароль.');
  }

  const unauthorized = await app.inject({ method: 'GET', url: '/api/habits' });
  assert.equal(unauthorized.statusCode, 401);

  const invalidBody = await app.inject({
    method: 'POST',
    url: '/api/register',
    payload: [],
  });
  assert.equal(invalidBody.statusCode, 400);

  const invalidTimezone = await app.inject({
    method: 'POST',
    url: '/api/register',
    payload: { nickname: 'eve', password: 'secret', timezone: 'Mars/Base' },
  });
  assert.equal(invalidTimezone.statusCode, 400);
});

test('GET /version returns the deployed full commit SHA as plain text', async (t) => {
  const previousSha = process.env.RENDER_GIT_COMMIT;
  const deployedSha = 'a'.repeat(40);
  process.env.RENDER_GIT_COMMIT = deployedSha;
  const app = await withTemporaryServer(t);

  try {
    const response = await app.inject({ method: 'GET', url: '/version' });

    assert.equal(response.statusCode, 200);
    assert.match(response.headers['content-type'], /^text\/plain; charset=utf-8/);
    assert.equal(response.body, deployedSha);
  } finally {
    if (previousSha === undefined) delete process.env.RENDER_GIT_COMMIT;
    else process.env.RENDER_GIT_COMMIT = previousSha;
  }
});
