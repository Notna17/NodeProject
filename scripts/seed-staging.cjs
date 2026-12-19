const { randomBytes } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { databasePath } = require('../dist/backend/sqlite/config');
const { hashPassword } = require('../dist/backend/auth');

if (process.env.DEPLOY_ENV !== 'staging') {
  throw new Error('Seed дозволено запускати лише з DEPLOY_ENV=staging.');
}

const path = databasePath();
const db = new DatabaseSync(path, { enableForeignKeyConstraints: true });
const insertUser = db.prepare(
  'INSERT INTO users (nickname, password_hash, timezone) VALUES (?, ?, ?)',
);
const insertHabit = db.prepare('INSERT INTO habits (user_id, name) VALUES (?, ?)');

try {
  db.exec('BEGIN');
  for (let userIndex = 0; userIndex < 3; userIndex += 1) {
    const token = randomBytes(6).toString('hex');
    const user = insertUser.run(
      `lab4_${token}_${userIndex}`,
      hashPassword(randomBytes(18).toString('base64url')),
      'UTC',
    );
    for (let habitIndex = 0; habitIndex < 2; habitIndex += 1) {
      insertHabit.run(
        Number(user.lastInsertRowid),
        `Staging habit ${randomBytes(4).toString('hex')}`,
      );
    }
  }
  db.exec('COMMIT');
  console.log('Додано випадкові staging записи: 3 users, 6 habits.');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
} finally {
  db.close();
}
