// Сесія існує лише в пам'яті поточної сторінки.
let token = null;

export function setToken(value) {
  token = value;
}

export function clearToken() {
  token = null;
}

async function request(path, { method = 'GET', body, authenticated = false } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authenticated && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: 'omit',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('Не вдалося з’єднатися із сервером. Перевірте з’єднання та спробуйте ще раз.');
  }

  let data = null;
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch {
      if (response.ok && method === 'GET') {
        throw new Error('Сервер повернув некоректну відповідь.');
      }
    }
  }
  if (!response.ok) {
    throw new Error(
      typeof data?.message === 'string' && data.message.trim()
        ? data.message
        : 'Не вдалося виконати запит. Спробуйте ще раз.',
    );
  }
  return data;
}

export const api = {
  register: (nickname, password, timezone) =>
    request('/api/register', { method: 'POST', body: { nickname, password, timezone } }),
  login: (nickname, password) =>
    request('/api/login', { method: 'POST', body: { nickname, password } }),
  habits: () => request('/api/habits', { authenticated: true }),
  addHabit: (name) =>
    request('/api/habits', { method: 'POST', body: { name }, authenticated: true }),
  completeHabit: (id) =>
    request(`/api/habits/${encodeURIComponent(id)}/complete`, {
      method: 'POST',
      authenticated: true,
    }),
  deleteHabit: (id) =>
    request(`/api/habits/${encodeURIComponent(id)}`, { method: 'DELETE', authenticated: true }),
};
