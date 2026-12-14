# Лабораторна №1 — specification

## Статус

- Версія: 1.0
- Дата: 2026-12-14
- Стандарт: `standarts/lab-spec-template.md`
- Вихідна ідея: `docs/specs/lab1-spec-draft.md`
- Project spec: `docs/specs/spec.md`

## Контекст

Перша лабораторна створює документаційну й інженерну основу репозиторію DailyHabit. Реалізація прикладної логіки не є ціллю цього етапу доти, доки не налаштовані standards, структура, скрипти перевірки й журнал вимог.

## Завдання

1. Описати ідею застосунку в README.
2. Налаштувати npm-пакети та Prettier.
3. Зафіксувати Conventional Commits і перевірку формату commit message.
4. Налаштувати `.gitignore` та локальні служебні файли.
5. Налаштувати Husky hook для перевірки test/format/build до комітів.
6. Створити standards для spec, MADR ADR, DoD і verification checklist.
7. Створити project spec та узгоджений lab1 spec.
8. Провести аудит відповідності структури spec.
9. Записати всю розмову з агентом у `ai/lab1.md`.
10. Зафіксувати вимогу записувати весь чат для наступних лабораторних.

## Scope

- Структура репозиторію та документація.
- npm-команди для форматування, перевірки й збірки.
- Smoke-тест репозиторію через `node --test`.
- Git hooks через Husky.
- Conventional Commits через commitlint або еквівалентну перевірку.
- Аудит трьох найбільшої невідповідності або лишніх залежностей.

## Out of scope

- Повна реалізація UI.
- Повна реалізація API, SQLite-схеми й прикладних модулів.
- Cookies або серверна persistence сесії.
- Фільтри, редагування, відновлення пароля та streak-и.

## Очікувана структура

- `README.md` — ідея застосунку та інструкції запуску/перевірки.
- `docs/specs/spec.md` — повна spec проєкту.
- `docs/specs/lab1-spec.md` — spec поточної лабораторної.
- `docs/specs/lab1-spec-draft.md` — вихідний драфт, який зберігається для історії.
- `docs/specs/audit.md` — аудит структури й залежностей.
- `standarts/spec-standard.md`.
- `standarts/adr-template-madr.md`.
- `standarts/dod.md`.
- `standarts/verification-checklist.md`.
- `standarts/lab-spec-template.md`.
- `ai/lab1.md` — повний журнал розмови.
- `.husky/` — Git hooks.
- `package.json`, `package-lock.json`, `tsconfig.json`, Prettier-конфігурація.

## Acceptance criteria

- README пояснює продукт і містить npm-команди для перевірок.
- У репозиторії існують усі стандарти першої лабораторної.
- Project spec описує сутності, модулі, їхню взаємодію й оновлення даних.
- Lab spec описує scope, out of scope і перевірки лабораторної.
- Prettier перевіряє форматовані файли.
- `npm test` успішно запускає мінімальний smoke-тест через `node --test`.
- `npm run build` успішно завершується.
- Husky hook перевіряє commit message і запускає `npm test` та `npm run build`.
- `.gitignore` виключає `node_modules`, build-артефакти, логи та локальні дані.
- Аудит перелічує top-3 невідповідності або лишні залежності.
- Журнал чатів містить усю розмову та вимогу додавати наступні лабораторні.

## Verification plan

- `npm run format:check` — перевіряє форматування.
- `npm test` — запускає Node test runner.
- `npm run build` — перевіряє збірку проєкту.
- Невдалий/успішний commit — перевіряє `commit-msg` і `pre-commit` hooks.

## Результат перевірки

- Format: `npm run format:check` проходить.
- Smoke test: `npm test` проходить.
- Build: `npm run build` проходить.
- Залежності: сумісні з Node 18; engine warnings усунені пінованими версіями.
- Аудит: див. `docs/specs/audit.md`, який містить top-3 невідповідності або ризики розширення.

## Вимога до наступних лабораторних

Для кожної наступної лабораторної весь чат з агентом має записуватися дослівно в відповідний файл журналу в `ai/` з чітким розділенням реплік користувача й агента. Не видаляються успішні рішення, питання, відповіді, проміжні перевірки чи помилки.
