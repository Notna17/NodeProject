# DailyHabit

DailyHabit — веб-застосунок для щоденного трекінгу особистих звичок. Користувач може зареєструватися або увійти, переглянути лише власні звички, створити звичку, позначити її виконаною на поточну дату користувача та видалити.

## Стек

- Frontend: JavaScript, HTML, CSS
- Backend: TypeScript
- База даних: SQLite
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

- `docs/specs/spec.md` — узгоджена спека проєкту.
- `docs/specs/lab1-spec.md` — вимоги першої лабораторної.
- `docs/specs/lab1-spec-draft.md` — вихідний драфт.
- `docs/specs/audit.md` — аудит структури й залежностей.
- `standarts/` — стандарти specs, MADR ADR, DoD і перевірки.
- `ai/lab1.md` — повна історія спілкування з агентом.

## Встановлення

```bash
npm install
```

## Перевірка

```bash
npm run format:check
npm test
npm run build
```

## Git commits

Commit-повідомлення мають відповідати Conventional Commits, наприклад:

```text
feat: add habit completion flow
docs: add project specification
chore: configure commit hook
```

Pre-commit hook перевіряє форматування, smoke-тест і збірку; commit-msg hook перевіряє формат повідомлення.
