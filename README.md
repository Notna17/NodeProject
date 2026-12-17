# DailyHabit

DailyHabit — веб-застосунок для щоденного трекінгу особистих звичок. Користувач може зареєструватися або увійти, переглянути лише власні звички, створити звичку, позначити її виконаною на поточну дату користувача та видалити.

## Стек

- Frontend: JavaScript, HTML, CSS
- Backend: TypeScript, Fastify
- Runtime: Node.js 26.15.0 (`.nvmrc`)
- База даних: SQLite через `node:sqlite` без ORM
- Менеджер пакетів: npm
- Форматування: Prettier
- Тест runner: Node.js `node --test`
- Git hooks: Husky та commitlint

## Основні можливості

- Стартова сторінка з формами входу й реєстрації.
- Реєстрація одразу авторизує користувача на поточній сторінці.
- Логін перевіряє nickname і пароль.
- Сесію зберігають лише в пам’яті frontend до перезавантаження або logout.
- Виконання звички рахується у IANA timezone користувача.
- Повторне виконання тієї самої звички протягом поточного локального дня недоступне.
- SQLite зберігає користувачів і звички після перезапуску сервера.

Позасcope: cookies і серверні сесії, фільтри, редагування профілю чи звички, відновлення пароля, streak-и та статистика.

## Структура документації

- `docs/specs/project/spec.md` — узгоджена спека проєкту.
- `docs/specs/labs/` — лабораторні спеки й вихідні драфти.
- `docs/audits/` — аудити структури та залежностей.
- `docs/adr/` — окреме місце ADR; записи створюються лише за прямою вказівкою користувача.
- `standarts/` — стандарти, шаблони та DoD лабораторної.
- `ai/` — окремий дослівний журнал для кожної лабораторної.
- `src/frontend/` і `src/backend/` — модулі frontend, HTTP, авторизації, логіки та SQLite.

## Встановлення

Потрібні Node.js 26.15.0 і Git. У корені репозиторію встановіть залежності командою `npm install`. Скопіюйте `.env.example` у `.env` і задайте `DATABASE_PATH` — базовий шлях до файлу БД. До назви файла автоматично додається хеш назви поточної Git-гілки, тому її робоча БД ізольована від БД інших гілок. Не зберігайте `.env` і файли БД у Git.

Створіть файл бази окремою командою `npm run db:init`, після чого запустіть `npm start`. Сервер ініціалізує схему та foreign keys, але не створює відсутній файл при звичайному запуску. Адреса відображається в логах; за замовчуванням операційна система обирає вільний порт на `127.0.0.1`. Для фіксованого порту задайте `PORT` у `.env` або середовищі.

Для кожного smoke/test прогону, який використовує БД, задайте окремий `DATABASE_PATH` у тимчасовому каталозі та видаліть цей каталог після прогону. Робочі бази для розробки не видаляються. Змінні процесу мають пріоритет над `.env`.

## Перевірка

```bash
npm run format:check
npm test
npm run build
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:coverage
npm run test:mutation
npm run test:all
```

- `npm run test:unit` збирає TypeScript і запускає unit-тести auth та прикладної логіки.
- `npm run test:integration` збирає TypeScript і перевіряє SQLite-модуль на окремій тимчасовій БД.
- `npm run test:e2e` збирає TypeScript і перевіряє повний HTTP/API workflow через Fastify і тимчасову SQLite БД.
- `npm run test:coverage` запускає unit-тести з вбудованим Node coverage; auth-модуль має досягати щонайменше 90% рядкового покриття.
- `npm run test:mutation` запускає відтворюваний Stryker-прогін для всього `src/backend/auth/index.ts` і створює сирий JSON-звіт у `reports/mutation/mutation.json`.
- `npm run test:all` збирає свіжий `dist`, запускає всі звичайні тестові набори і потім Stryker-мутації. Тимчасові БД створюються та видаляються наборами тестів; raw reports і тимчасова `.stryker-tmp` директорія не комітяться.

## Git commits

Commit-повідомлення мають відповідати Conventional Commits, наприклад:

```text
feat: add habit completion flow
docs: add project specification
chore: configure commit hook
```

Pre-commit hook перевіряє форматування, smoke-тест і збірку; commit-msg hook перевіряє формат повідомлення.

Кожен коміт, створений агентом, має містити trailer `Co-authored-by: Copilot <198982749+Copilot@users.noreply.github.com>`.
