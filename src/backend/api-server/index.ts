import Fastify, { FastifyRequest } from 'fastify';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { authService } from '@dailyhabit/auth';
import { createHabit, listHabits, login, register, today } from '../logic';
import { AppError, RequestContext, Store } from '../logic/types';

export function createServer(store: Store) {
  const app = Fastify({ logger: { level: 'trace' }, genReqId: () => randomUUID() });
  const context = (request: FastifyRequest): RequestContext => ({
    store,
    requestId: request.id,
    log: request.log,
  });
  const body = (request: FastifyRequest): Record<string, unknown> => {
    if (!request.body || typeof request.body !== 'object' || Array.isArray(request.body))
      throw new AppError(400, 'Некоректне тіло запиту.');
    return request.body as Record<string, unknown>;
  };
  const id = (request: FastifyRequest): number => {
    const number = Number((request.params as { id: string }).id);
    if (!Number.isSafeInteger(number) || number < 1) throw new AppError(400, 'Некоректний id.');
    return number;
  };
  app.setErrorHandler((error, request, reply) => {
    const candidate =
      error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : undefined;
    const status =
      typeof candidate === 'number' && candidate >= 400 && candidate < 500 ? candidate : 500;
    request.log.error({ err: error }, 'Помилка запиту');
    return reply.status(status).send({
      message:
        status === 500
          ? 'Внутрішня помилка сервера.'
          : error instanceof Error
            ? error.message
            : 'Помилка запиту.',
    });
  });
  app.setNotFoundHandler((_request, reply) =>
    reply.status(404).send({ message: 'Маршрут не знайдено.' }),
  );
  app.get('/version', (_request, reply) =>
    reply.type('text/plain; charset=utf-8').send(process.env.RENDER_GIT_COMMIT ?? 'unknown'),
  );
  const assets = [
    ['/', 'src/frontend/ui/index.html', 'text/html; charset=utf-8'],
    ['/styles.css', 'src/frontend/ui/styles.min.css', 'text/css; charset=utf-8'],
    ['/app.js', 'src/frontend/ui/app.js', 'text/javascript; charset=utf-8'],
    ['/client.js', 'src/frontend/api-client/client.js', 'text/javascript; charset=utf-8'],
  ];
  for (const [url, file, type] of assets)
    app.get(url, (_request, reply) => reply.type(type).send(readFileSync(resolve(file))));
  app.post('/api/register', (request, reply) =>
    reply.code(201).send({ token: register(context(request), body(request)) }),
  );
  app.post('/api/login', (request) => ({ token: login(context(request), body(request)) }));
  app.get('/api/habits', (request) => {
    const ctx = context(request);
    return {
      habits: listHabits(ctx, authService.authenticate(ctx, request.headers.authorization)),
    };
  });
  app.post('/api/habits', (request, reply) => {
    const ctx = context(request);
    createHabit(ctx, authService.authenticate(ctx, request.headers.authorization), body(request));
    return reply.code(201).send({});
  });
  app.post('/api/habits/:id/complete', (request) => {
    const ctx = context(request);
    const user = authService.authenticate(ctx, request.headers.authorization);
    if (!ctx.store.completeHabit(ctx, user.id, id(request), today(user)))
      throw new AppError(404, 'Звичку не знайдено або вже виконано.');
    return {};
  });
  app.delete('/api/habits/:id', (request, reply) => {
    const ctx = context(request);
    const user = authService.authenticate(ctx, request.headers.authorization);
    if (!ctx.store.deleteHabit(ctx, user.id, id(request)))
      throw new AppError(404, 'Звичку не знайдено.');
    return reply.code(204).send();
  });
  return app;
}
