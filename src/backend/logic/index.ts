import { AppError, RequestContext, User } from './types';
import { authService } from '@dailyhabit/auth';

type JsonBody = Record<string, unknown>;

function value(input: unknown, name: string, max: number): string {
  if (typeof input !== 'string' || !input.trim() || input.trim().length > max)
    throw new AppError(400, `Некоректне поле ${name}.`);
  return input.trim();
}

function password(input: unknown): string {
  if (typeof input !== 'string' || !input.length)
    throw new AppError(400, 'Некоректне поле password.');
  return input;
}

export function register(context: RequestContext, body: JsonBody): string {
  const nickname = value(body.nickname, 'nickname', 40);
  const pass = password(body.password);
  const timezone = body.timezone === undefined ? 'UTC' : value(body.timezone, 'timezone', 100);
  try {
    if (/^[+-]/.test(timezone)) throw new Error('offset');
    new Intl.DateTimeFormat('en', { timeZone: timezone });
  } catch {
    throw new AppError(400, 'Некоректне поле timezone.');
  }
  if (context.store.findUser(context, nickname)) throw new AppError(409, 'Nickname вже зайнятий.');
  const user = context.store.createUser(
    context,
    nickname,
    authService.hashPassword(pass),
    timezone,
  );
  context.log.info('Користувача зареєстровано');
  return authService.issueToken(user);
}

export function login(context: RequestContext, body: JsonBody): string {
  const nickname = value(body.nickname, 'nickname', 40);
  const pass = password(body.password);
  const user = context.store.findUser(context, nickname);
  if (!user || !authService.verifyPassword(pass, user.password_hash))
    throw new AppError(401, 'Невірний nickname або пароль.');
  return authService.issueToken(user);
}

export function today(user: User): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: user.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function listHabits(context: RequestContext, user: User) {
  const date = today(user);
  return context.store
    .listHabits(context, user.id, date)
    .map((habit) => ({ ...habit, completed: habit.last_completion === date }));
}

export function createHabit(ctx: RequestContext, user: User, body: JsonBody): void {
  ctx.store.createHabit(ctx, user.id, value(body.name, 'name', 250));
}
