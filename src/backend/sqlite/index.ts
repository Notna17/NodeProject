import { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { Habit, Store, User } from '../logic/types';

export function initializeDatabase(path: string): void {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.close();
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
  sql`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY, nickname TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, timezone TEXT NOT NULL DEFAULT 'UTC'
  )`.run();
  sql`CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id),
    name TEXT NOT NULL, last_completion TEXT
  )`.run();
  sql`CREATE INDEX IF NOT EXISTS habits_user_id ON habits(user_id)`.run();
  return {
    findUser: (nickname) =>
      sql`SELECT id, nickname, password_hash, timezone FROM users WHERE nickname = ${nickname}`.get() as unknown as
        | User
        | undefined,
    findUserById: (id) =>
      sql`SELECT id, nickname, password_hash, timezone FROM users WHERE id = ${id}`.get() as unknown as
        | User
        | undefined,
    createUser: (nickname, passwordHash, timezone) => {
      const result =
        sql`INSERT INTO users (nickname, password_hash, timezone) VALUES (${nickname}, ${passwordHash}, ${timezone})`.run();
      return {
        id: Number(result.lastInsertRowid),
        nickname,
        password_hash: passwordHash,
        timezone,
      };
    },
    listHabits: (userId, today) => {
      sql`UPDATE habits SET last_completion = NULL WHERE user_id = ${userId} AND last_completion > ${today}`.run();
      return sql`SELECT id, user_id, name, last_completion FROM habits WHERE user_id = ${userId} ORDER BY last_completion ASC, id ASC`.all() as unknown as Habit[];
    },
    createHabit: (userId, name) => {
      sql`INSERT INTO habits (user_id, name) VALUES (${userId}, ${name})`.run();
    },
    completeHabit: (userId, id, today) =>
      Number(
        sql`UPDATE habits SET last_completion = ${today} WHERE user_id = ${userId} AND id = ${id} AND (last_completion IS NULL OR last_completion <> ${today})`.run()
          .changes,
      ) === 1,
    deleteHabit: (userId, id) =>
      Number(sql`DELETE FROM habits WHERE user_id = ${userId} AND id = ${id}`.run().changes) === 1,
    close: () => db.close(),
  };
}
