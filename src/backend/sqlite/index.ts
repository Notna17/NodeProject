import { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Habit, RequestLogContext, Store, User } from '../logic/types';

export function initializeDatabase(path: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.close();
}

export function migrateDatabase(path: string): void {
  if (!existsSync(path))
    throw new Error(`Файл бази відсутній: ${path}. Спершу виконайте ініціалізацію.`);
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: true });
  try {
    db.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY,
        nickname TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        timezone TEXT NOT NULL DEFAULT 'UTC'
      );
      CREATE TABLE IF NOT EXISTS habits (
        id INTEGER PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id),
        name TEXT NOT NULL,
        last_completion TEXT
      );
    `);
  } finally {
    db.close();
  }
}

export function createIndexes(path: string): void {
  if (!existsSync(path))
    throw new Error(`Файл бази відсутній: ${path}. Спершу виконайте ініціалізацію.`);
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: true });
  try {
    db.exec('CREATE INDEX IF NOT EXISTS habits_user_id ON habits(user_id)');
  } finally {
    db.close();
  }
}

export function openStore(path: string): Store & { close(): void } {
  if (!existsSync(path))
    throw new Error(`Файл бази відсутній: ${path}. Спершу виконайте ініціалізацію.`);
  const db = new DatabaseSync(path, { enableForeignKeyConstraints: true });
  const sql = (strings: TemplateStringsArray, ...values: SQLInputValue[]) => {
    const statement = db.prepare(strings.join('?'));
    return {
      get: () => statement.get(...values),
      all: () => statement.all(...values),
      run: () => statement.run(...values),
    };
  };
  sql`PRAGMA foreign_keys = ON`.run();
  return {
    findUser: (context: RequestLogContext, nickname) => {
      context.log.debug('sqlite.users.findByNickname');
      const user =
        sql`SELECT id, nickname, password_hash, timezone FROM users WHERE nickname = ${nickname}`.get();
      return user as unknown as User | undefined;
    },
    findUserById: (context: RequestLogContext, id) => {
      context.log.debug('sqlite.users.findById');
      const user =
        sql`SELECT id, nickname, password_hash, timezone FROM users WHERE id = ${id}`.get();
      return user as unknown as User | undefined;
    },
    createUser: (context: RequestLogContext, nickname, passwordHash, timezone) => {
      context.log.debug('sqlite.users.create');
      const result =
        sql`INSERT INTO users (nickname, password_hash, timezone) VALUES (${nickname}, ${passwordHash}, ${timezone})`.run();
      return {
        id: Number(result.lastInsertRowid),
        nickname,
        password_hash: passwordHash,
        timezone,
      };
    },
    listHabits: (context: RequestLogContext, userId, today) => {
      context.log.debug('sqlite.habits.clearFutureCompletionDates');
      sql`UPDATE habits SET last_completion = NULL WHERE user_id = ${userId} AND last_completion > ${today}`.run();
      context.log.debug('sqlite.habits.listByOwner');
      const habits =
        sql`SELECT id, user_id, name, last_completion FROM habits WHERE user_id = ${userId} ORDER BY last_completion ASC, id ASC`.all();
      return habits as unknown as Habit[];
    },
    createHabit: (context: RequestLogContext, userId, name) => {
      context.log.debug('sqlite.habits.create');
      sql`INSERT INTO habits (user_id, name) VALUES (${userId}, ${name})`.run();
    },
    completeHabit: (context: RequestLogContext, userId, id, today) => {
      context.log.debug('sqlite.habits.complete');
      const changes =
        sql`UPDATE habits SET last_completion = ${today} WHERE user_id = ${userId} AND id = ${id} AND (last_completion IS NULL OR last_completion <> ${today})`.run()
          .changes;
      return Number(changes) === 1;
    },
    deleteHabit: (context: RequestLogContext, userId, id) => {
      context.log.debug('sqlite.habits.delete');
      const changes = sql`DELETE FROM habits WHERE user_id = ${userId} AND id = ${id}`.run()
        .changes;
      return Number(changes) === 1;
    },
    close: () => db.close(),
  };
}
