import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:4173';
const runId = __ENV.RUN_ID || 'local';
const password = 'lab5-local-only-password';
const registerMs = new Trend('api_register_ms', true);
const loginMs = new Trend('api_login_ms', true);
const listMs = new Trend('api_list_habits_ms', true);
const createMs = new Trend('api_create_habit_ms', true);
const completeMs = new Trend('api_complete_habit_ms', true);
const deleteMs = new Trend('api_delete_habit_ms', true);

export const options = {
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

function post(path, body, name, trend, token) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = http.post(`${baseUrl}${path}`, JSON.stringify(body), {
    headers,
    tags: { name },
  });
  if (trend) trend.add(response.timings.duration);
  return response;
}

function get(path, token, name, trend) {
  const response = http.get(`${baseUrl}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    tags: { name },
  });
  if (trend) trend.add(response.timings.duration);
  return response;
}

export default function () {
  sleep(2);
  const nickname = `l5${runId}u${__VU}i${__ITER}`;
  const registration = post(
    '/api/register',
    { nickname, password, timezone: 'UTC' },
    'POST /api/register',
    registerMs,
  );

  const login = post('/api/login', { nickname, password }, 'POST /api/login', loginMs);
  if (!check(login, { 'login returns 200': (r) => r.status === 200 })) return;
  const token = login.json('token');
  if (typeof token !== 'string' || token.length === 0) return;

  const initialList = get('/api/habits', token, 'GET /api/habits', listMs);
  if (!check(initialList, { 'initial list returns 200': (r) => r.status === 200 })) return;

  const habitName = `lab5-${__VU}-${__ITER}`;
  const created = post('/api/habits', { name: habitName }, 'POST /api/habits', createMs, token);
  if (!check(created, { 'create returns 201': (r) => r.status === 201 })) return;

  const currentList = get('/api/habits', token, 'GET /api/habits', listMs);
  if (!check(currentList, { 'list after create returns 200': (r) => r.status === 200 })) return;
  const habit = currentList.json('habits').find((item) => item.name === habitName);
  if (!habit) return;

  const completed = post(
    `/api/habits/${habit.id}/complete`,
    undefined,
    'POST /api/habits/:id/complete',
    completeMs,
    token,
  );
  if (!check(completed, { 'complete returns 200': (r) => r.status === 200 })) return;

  const deleted = http.del(`${baseUrl}/api/habits/${habit.id}`, null, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    tags: { name: 'DELETE /api/habits/:id' },
  });
  deleteMs.add(deleted.timings.duration);
  check(deleted, { 'delete returns 204': (r) => r.status === 204 });
}
