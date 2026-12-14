# Лабораторна №1 — specification

## Статус

- Версія: 1.1
- Дата: 2026-12-14
- Стандарт: `standarts/templates/lab-spec-template.md`
- Вихідна ідея: `docs/specs/labs/lab1-spec-draft.md`
- Project spec: `docs/specs/project/spec.md`
- DoD: `standarts/dod/lab-dod.md`
- Журнал: `ai/lab1.md`

## Контекст

Перша лабораторна створює документаційну й інженерну основу репозиторію DailyHabit. Повна реалізація прикладної логіки не є ціллю цього етапу. У `src/` мають бути створені каталоги погоджених модулів із заглушками-описами, але без коду.

## Завдання

1. Описати ідею застосунку в README.
2. Налаштувати npm-пакети та Prettier.
3. Зафіксувати Conventional Commits і перевірку формату commit message.
4. Налаштувати `.gitignore` та локальні службові файли.
5. Налаштувати Husky hooks для перевірки test/format/build до комітів.
6. Створити стандарти для spec, ADR (MADR як формат шаблону), DoD лабораторної та verification checklist. Не створювати записи ADR без окремої вказівки користувача.
7. Створити project spec та узгоджений lab1 spec.
8. Створити у `src/` каталоги погоджених модулів і в кожному — заглушку, що називає модуль і його відповідальність, без вихідного коду.
9. Провести аудит відповідності структури spec.
10. Записати всю розмову з агентом дослівно в журнал цієї лабораторної.
11. Зафіксувати правило окремого журналу на кожну наступну лабораторну.

## Scope

- Структура репозиторію та документація.
- npm-команди для форматування, перевірки й збірки.
- Smoke-тест репозиторію через `node --test`.
- Git hooks через Husky.
- Conventional Commits через commitlint або еквівалентну перевірку.
- Каталоги модулів і текстові заглушки без коду.
- Аудит трьох найбільших невідповідностей або лишніх залежностей.

## Out of scope

- Повна реалізація UI.
- Повна реалізація API, SQLite-схеми й прикладних модулів.
- Реалізація функціонального коду в заглушках модулів.
- Cookies або серверна persistence сесії.
- Фільтри, редагування, відновлення пароля та streak-и.
- Фактичні ADR-записи без прямої вказівки користувача.

## Очікувана структура

- `README.md` — ідея застосунку та інструкції запуску/перевірки.
- `docs/specs/project/spec.md` — project spec.
- `docs/specs/labs/lab1-spec.md` — spec поточної лабораторної.
- `docs/specs/labs/lab1-spec-draft.md` — вихідний драфт.
- `docs/audits/lab1-audit.md` — аудит структури й залежностей.
- `docs/adr/README.md` — правило розташування ADR; папка не містить записів без вказівки користувача.
- `standarts/spec-standard.md`.
- `standarts/templates/adr-template-madr.md`.
- `standarts/templates/lab-spec-template.md`.
- `standarts/dod/lab-dod.md`.
- `standarts/verification-checklist.md`.
- `ai/lab1.md` — дослівний журнал цієї лабораторної.
- `src/frontend/api-client/README.md` і `src/frontend/ui/README.md` — заглушки модулів без коду.
- `src/backend/api-server/README.md`, `auth/README.md`, `sqlite/README.md`, `logic/README.md` — заглушки модулів без коду.
- `.husky/` — Git hooks.
- `package.json`, `package-lock.json`, `tsconfig.json`, Prettier-конфігурація.

## Acceptance criteria

- README пояснює продукт і містить npm-команди для перевірок.
- Документи розміщені у відповідних папках: project specs, lab specs, ADR, audits, standards, templates та журнали розділені.
- Project spec описує сутності, модулі, їхню взаємодію й оновлення даних.
- Lab spec описує scope, out of scope і перевірки лабораторної.
- У `src/` є погоджені каталоги `frontend/api-client`, `frontend/ui`, `backend/api-server`, `backend/auth`, `backend/sqlite`, `backend/logic`.
- У кожному модулі є текстова заглушка, яка описує його назву/відповідальність і не містить коду.
- Записи ADR не створюються без окремої вказівки користувача; ADR-шаблон дозволений як стандарт.
- Prettier перевіряє форматовані файли.
- `npm test` успішно запускає мінімальний smoke-тест через `node --test`.
- `npm run build` успішно завершується.
- Husky hooks перевіряють commit message і запускають `npm test`, `npm run build` та форматування.
- `.gitignore` виключає `node_modules`, build-артефакти, логи та локальні дані.
- Аудит перелічує top-3 невідповідності або лишні залежності.
- Журнал містить дослівно всі репліки user/agent цієї лабораторної, включно з усіма питаннями та відповідями.
- Для кожної лабораторної ведеться окремий журнал у `ai/` з відповідною назвою.

## Verification plan

- `npm run format:check` — перевіряє форматування.
- `npm test` — запускає Node test runner.
- `npm run build` — перевіряє збірку проєкту.
- `git diff --check` — перевіряє whitespace у diff.
- Успішний commit перевіряє `commit-msg` і `pre-commit` hooks.
- DoD має підтвердити проходження кожного виду перевірки, що застосовується до поточної лабораторної.

## Результат перевірки

- Format: `npm run format:check` проходить.
- Smoke test: `npm test` проходить.
- Build: `npm run build` проходить.
- Аудит: див. `docs/audits/lab1-audit.md`.

## Вимога до наступних лабораторних

Для кожної лабораторної створюється окремий файл журналу в `ai/` (наприклад, `ai/lab2.md`). Журнал ведеться дослівно: без переказу, пропусків або виправлення мовних помилок; із точним текстом реплік користувача та агента, включно з уточнюючими питаннями, відповідями, рішеннями й фінальними відповідями. DoD лабораторної має посилатися на журнал саме відповідної лабораторної, а не завжди на `ai/lab1.md`.

Кожен коміт, створений агентом, містить trailer `Co-authored-by: Copilot <198982749+Copilot@users.noreply.github.com>`.
