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
- `packages/auth/` — internal `@dailyhabit/auth` package з typed contract і DI factory; `src/backend/auth/` — сумісний facade.

## Встановлення

Потрібні Node.js 26.15.0 і Git. У корені репозиторію встановіть залежності командою `npm install`. Скопіюйте `.env.example` у `.env` і задайте `DATABASE_PATH` — базовий шлях до файлу БД. До назви файла автоматично додається хеш назви поточної Git-гілки, тому її робоча БД ізольована від БД інших гілок. Не зберігайте `.env` і файли БД у Git.

`npm start` створює SQLite-файл за відсутності, виконує schema migrations та індекси, і лише потім відкриває HTTP listener. Для окремого локального створення файлу виконайте `npm run db:init`; ручні `npm run db:migrate` і `npm run db:indexes` відповідають окремим крокам pipeline. Адреса відображається в логах; локально сервер слухає `127.0.0.1`, а на Render — мережевий інтерфейс сервісу та заданий Render `PORT`.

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
npm run db:init
npm run db:migrate
npm run db:indexes
npm run db:seed:staging
```

- `npm run test:unit` збирає TypeScript і запускає unit-тести auth та прикладної логіки.
- `npm run test:integration` збирає TypeScript і перевіряє SQLite-модуль на окремій тимчасовій БД.
- `npm run test:e2e` збирає TypeScript і перевіряє повний HTTP/API workflow через Fastify і тимчасову SQLite БД.
- `npm run test:coverage` запускає unit-тести з вбудованим Node coverage; auth-модуль має досягати щонайменше 90% рядкового покриття.
- `npm run test:mutation` запускає відтворюваний Stryker-прогін для всього `src/backend/auth/index.ts` і створює сирий JSON-звіт у `reports/mutation/mutation.json`.
- `npm run test:all` збирає свіжий `dist`, запускає всі звичайні тестові набори і потім Stryker-мутації. Тимчасові БД створюються та видаляються наборами тестів; raw reports і тимчасова `.stryker-tmp` директорія не комітяться.
- `npm run db:init` збирає проєкт і створює SQLite-файл без таблиць.
- `npm run db:migrate` створює відсутні таблиці; `npm run db:indexes` окремо створює індекси. Обидві операції idempotent; спершу виконайте `npm run build` і `npm run db:init`.
- `npm run db:seed:staging` додає випадкові тестові дані лише з `DEPLOY_ENV=staging`; команда відхиляється в інших режимах і використовується тільки на тимчасовій staging DB.

## Performance-перевірки (Lab 5)

Виміри виконуються лише локально на тимчасовій SQLite; скрипти самі запускають застосунок на `127.0.0.1` і ніколи не звертаються до production. Lighthouse та Puppeteer Core зафіксовані в `package-lock.json`. На Linux x64 встановіть pinned k6 у виключений з Git каталог командою `npm run perf:install-k6` (скрипт перевіряє офіційний SHA-256). Chromium for Testing встановлюється так: `npm exec -- browsers install chrome@159.0.8154.112 --path .local/chrome`.

- `npm run perf:lighthouse` збирає застосунок, вимірює стартовий екран і авторизований список звичок на mobile та desktop. HTML/JSON звіти зберігаються у `.local/lab5/lighthouse/`; для snapshot екрана звичок Lighthouse не надає навігаційні performance metrics, тож вони позначаються як недоступні, а не як нуль.
- `npm run perf:k6` виконує п’ять повторів рівнів 1/5/10 VU по 2 хв на рівень; кожна ітерація створює унікального тестового користувача, виконує login, list, create, complete і delete та має 2-секундну паузу. Кожен повтор має новий сервер і тимчасову SQLite. Результати p50/p95/p99, rates та raw logs лежать у `.local/lab5/k6/`.
- `npm run perf:profile` виконує той самий flow при 5 VU протягом 2 хв та зберігає Node.js CPU profile у `.local/lab5/k6/`.
- `npm run perf:db -- <path-to-sqlite>` аналізує тимчасову БД з k6-прогону: індекси, `EXPLAIN QUERY PLAN` та 250 повторів часу SELECT; це локальна SQL microbenchmark, не HTTP latency.
- `npm run perf:summarize -- <k6-run-directory>` агрегує збережені summary за кожним VU та повтором, включно з p50/p95/p99 і розкидом.
- Для перевірки harness без baseline: `PERF_REPETITIONS=1 PERF_VUS=1 PERF_DURATION=10s npm run perf:k6`. Скорочений smoke-run не є baseline і не входить до звіту.

Сирі DB, profiles і Lighthouse reports залишаються в ігнорованому `.local/`; у Git комітяться лише зведені виміри й звіти. Абсолютних performance thresholds немає: порівнюється медіанний p95 того самого API fetch до/після екстракції.

## CI/CD і Render deployment

Workflow [CI/CD](.github/workflows/ci-cd.yml) запускає для PR до `main` commitlint для кожного commit, `npm run format:check`, перевірку Prettier для YAML-конфігурацій, `npm run build` і `npm test`. Це blocking required check; Stryker навмисно не запускається в CI. Щоб це правило застосовувалось у GitHub, у Settings → Branches/Rulesets налаштуйте для `main` обов'язковий PR, забороніть прямий push та вимагайте status check **CI and CD / Required checks**. Approval не потрібен; GitHub branch protection не можна зафіксувати самим workflow файлом.

Після merge workflow запускає тимчасовий staging на GitHub Actions runner: виділена SQLite база, schema migrations, індекси й випадковий seed виконуються окремими blocking кроками. Runner не отримує production DB credentials чи доступ до неї. Після успіху workflow надсилає Render deploy hook із тим самим повним SHA, чекає поки `GET /version` покаже цей SHA та видаляє тимчасові файли.

Для production:

1. Створіть Render Blueprint із [render.yaml](render.yaml) та створіть публічний Free Web Service `dailyhabit` із гілки `main`. Auto-deploy має залишатися вимкненим, щоб production deploy не оминав staging gate у GitHub Actions.
2. У Render Dashboard створіть Deploy Hook для сервісу.
3. У GitHub Settings → Secrets and variables → Actions додайте secret `RENDER_DEPLOY_HOOK_URL` зі значенням hook URL і repository variable `RENDER_PRODUCTION_URL` з публічною URL сервісу без кінцевого `/`.
4. Налаштуйте `main` branch protection згідно з інструкцією вище. Після merge workflow спершу перевіряє staging, потім deploy-ить pin-ений SHA через hook.

Render виконує Blue-Green rollout із TCP readiness check: стара версія лишається активною, доки нова не слухає порт після migrations. Production `/version` повертає raw plain-text повний `RENDER_GIT_COMMIT`. Не додавайте hook URL чи інші секрети в Git, workflow output або `render.yaml`.

Render Free не підтримує persistent disk, а його файлову систему очищено при restart, spin-down і redeploy. Тому production SQLite дані цієї навчальної конфігурації можуть бути втрачені; seed у production не запускається. Це прийняте обмеження лабораторної, не гарантія зберігання даних.

## Git commits

Commit-повідомлення мають відповідати Conventional Commits, наприклад:

```text
feat: add habit completion flow
docs: add project specification
chore: configure commit hook
```

Pre-commit hook перевіряє форматування, smoke-тест і збірку; commit-msg hook перевіряє формат повідомлення.

Кожен коміт, створений агентом, має містити trailer `Co-authored-by: Copilot <198982749+Copilot@users.noreply.github.com>`.
