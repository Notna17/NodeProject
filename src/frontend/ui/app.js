import { api, clearToken, setToken } from '/client.js';

const $ = (id) => document.getElementById(id);
const authForm = $('auth-form');
const habitForm = $('habit-form');
const nickname = $('nickname');
const password = $('password');
const timezone = $('timezone');
const habitName = $('habit-name');
let mode = 'login';
let session = 0;
let busy = false;
let habits = [];
let loggedIn = false;
let listOutdated = false;

function showMessage(element, message = '') {
  element.textContent = message;
  element.hidden = !message;
}

function setBusy(value) {
  busy = value;
  $('auth-submit').disabled = value;
  $('login-tab').disabled = value;
  $('register-tab').disabled = value;
  $('add-submit').disabled = value;
  $('retry').disabled = value;
  $('habit-list')
    .querySelectorAll('button')
    .forEach((button) => {
      button.disabled = value || listOutdated;
    });
}

function switchMode(nextMode) {
  mode = nextMode;
  const registering = mode === 'register';
  $('login-tab').classList.toggle('active', !registering);
  $('register-tab').classList.toggle('active', registering);
  $('login-tab').setAttribute('aria-pressed', String(!registering));
  $('register-tab').setAttribute('aria-pressed', String(registering));
  $('timezone-field').hidden = !registering;
  timezone.required = registering;
  password.autocomplete = registering ? 'new-password' : 'current-password';
  $('auth-title').textContent = registering ? 'Почнімо разом' : 'Раді бачити знову';
  $('auth-description').textContent = registering
    ? 'Створи свій простір для маленьких змін.'
    : 'Увійди, щоб продовжити свій шлях.';
  $('auth-submit').textContent = registering ? 'Зареєструватися →' : 'Увійти →';
  showMessage($('auth-error'));
}

function validTimezone(value) {
  if (/^[+-]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('uk', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

if (typeof Intl.supportedValuesOf === 'function') {
  for (const zone of Intl.supportedValuesOf('timeZone')) {
    const option = document.createElement('option');
    option.value = zone;
    $('timezones').append(option);
  }
}

$('login-tab').addEventListener('click', () => switchMode('login'));
$('register-tab').addEventListener('click', () => switchMode('register'));

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (busy) return;
  showMessage($('auth-error'));
  const name = nickname.value.trim();
  const zone = timezone.value.trim();
  if (!name || name.length > 40) {
    showMessage($('auth-error'), 'Введи нікнейм: від 1 до 40 символів.');
    nickname.focus();
    return;
  }
  if (!password.value) {
    showMessage($('auth-error'), 'Введи пароль.');
    password.focus();
    return;
  }
  if (mode === 'register' && (!zone || !validTimezone(zone))) {
    showMessage($('auth-error'), 'Введи коректний IANA часовий пояс або UTC.');
    timezone.focus();
    return;
  }

  const currentSession = session;
  setBusy(true);
  try {
    const result =
      mode === 'register'
        ? await api.register(name, password.value, zone)
        : await api.login(name, password.value);
    if (session !== currentSession) return;
    if (typeof result?.token !== 'string' || !result.token) {
      throw new Error('Сервер повернув некоректну відповідь авторизації.');
    }
    setToken(result.token);
    loggedIn = true;
    password.value = '';
    $('auth-view').hidden = true;
    $('habits-view').hidden = false;
    $('logout').hidden = false;
    $('habits-title').focus();
    await loadHabits(currentSession);
  } catch (error) {
    if (session === currentSession) showMessage($('auth-error'), error.message);
  } finally {
    if (session === currentSession) setBusy(false);
  }
});

function renderHabits() {
  const list = $('habit-list');
  list.replaceChildren();
  $('habit-count').textContent = `${habits.length} ${habitWord(habits.length)}`;
  $('empty-state').hidden = habits.length !== 0;
  for (const habit of habits) {
    const item = document.createElement('li');
    item.className = 'habit-item';
    const marker = document.createElement('span');
    marker.className = `habit-marker${habit.completed ? ' completed' : ''}`;
    marker.setAttribute('aria-hidden', 'true');
    marker.textContent = habit.completed ? '✓' : '○';
    const details = document.createElement('div');
    details.className = 'habit-details';
    const title = document.createElement('h3');
    title.textContent = habit.name;
    const status = document.createElement('p');
    status.textContent = habit.completed
      ? 'Виконано сьогодні'
      : habit.last_completion
        ? `Востаннє: ${habit.last_completion}`
        : 'Ще не виконувалась';
    details.append(title, status);
    const actions = document.createElement('div');
    actions.className = 'habit-actions';
    if (!habit.completed) {
      const complete = document.createElement('button');
      complete.type = 'button';
      complete.className = 'button button-complete';
      complete.textContent = 'Виконано ✓';
      complete.setAttribute('aria-label', `Виконано ✓: позначити звичку «${habit.name}»`);
      complete.disabled = busy || listOutdated;
      complete.addEventListener('click', () =>
        mutateHabit(() => api.completeHabit(habit.id), 'Звичку виконано.'),
      );
      actions.append(complete);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'button button-delete';
    remove.textContent = 'Видалити';
    remove.setAttribute('aria-label', `Видалити звичку «${habit.name}»`);
    remove.disabled = busy || listOutdated;
    remove.addEventListener('click', () =>
      mutateHabit(() => api.deleteHabit(habit.id), 'Звичку видалено.'),
    );
    actions.append(remove);
    item.append(marker, details, actions);
    list.append(item);
  }
}

function habitWord(count) {
  const last = count % 10;
  const lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return 'звичка';
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'звички';
  return 'звичок';
}

async function loadHabits(currentSession) {
  $('loading').hidden = false;
  $('empty-state').hidden = true;
  $('retry').hidden = true;
  showMessage($('habits-error'));
  try {
    const result = await api.habits();
    if (session !== currentSession) return false;
    if (!Array.isArray(result?.habits))
      throw new Error('Сервер повернув некоректний список звичок.');
    habits = [...result.habits].sort((a, b) => {
      if (!a.last_completion) return b.last_completion ? -1 : 0;
      if (!b.last_completion) return 1;
      return a.last_completion.localeCompare(b.last_completion);
    });
    listOutdated = false;
    renderHabits();
    return true;
  } catch (error) {
    if (session === currentSession) {
      listOutdated = true;
      showMessage($('habits-error'), error.message);
      $('retry').hidden = false;
    }
    return false;
  } finally {
    if (session === currentSession) $('loading').hidden = true;
  }
}

async function mutateHabit(action, message, afterSuccess) {
  if (busy) return;
  const currentSession = session;
  showMessage($('habits-error'));
  $('habits-status').textContent = '';
  setBusy(true);
  try {
    await action();
    if (session !== currentSession) return;
    listOutdated = true;
    if (afterSuccess) afterSuccess();
    $('habits-status').textContent = message;
    await loadHabits(currentSession);
  } catch (error) {
    if (session === currentSession) showMessage($('habits-error'), error.message);
  } finally {
    if (session === currentSession) setBusy(false);
  }
}

habitForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (busy) return;
  showMessage($('habit-error'));
  const name = habitName.value.trim();
  if (!name || name.length > 250) {
    showMessage($('habit-error'), 'Введи назву звички: від 1 до 250 символів.');
    habitName.focus();
    return;
  }
  mutateHabit(
    () => api.addHabit(name),
    'Звичку додано.',
    () => {
      habitName.value = '';
    },
  );
});

$('retry').addEventListener('click', async () => {
  if (busy) return;
  const currentSession = session;
  setBusy(true);
  await loadHabits(currentSession);
  if (session === currentSession) setBusy(false);
});

async function refreshWhenVisible() {
  if (!loggedIn || busy || document.hidden) return;
  const currentSession = session;
  setBusy(true);
  await loadHabits(currentSession);
  if (session === currentSession) setBusy(false);
}

document.addEventListener('visibilitychange', refreshWhenVisible);
setInterval(refreshWhenVisible, 60_000);

$('logout').addEventListener('click', () => {
  session += 1;
  clearToken();
  loggedIn = false;
  listOutdated = false;
  habits = [];
  $('habit-list').replaceChildren();
  $('habit-count').textContent = '0 звичок';
  $('habits-view').hidden = true;
  $('auth-view').hidden = false;
  $('logout').hidden = true;
  $('loading').hidden = true;
  $('retry').hidden = true;
  $('habits-status').textContent = '';
  showMessage($('habits-error'));
  showMessage($('habit-error'));
  authForm.reset();
  habitForm.reset();
  switchMode('login');
  setBusy(false);
  nickname.focus();
});
