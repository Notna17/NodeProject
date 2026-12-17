# Аудит лабораторної №4 — CI/CD

## Статус аудиту

- Дата: 2026-12-17
- Статус: локальна реалізація та перевірки пройшли; GitHub branch protection і фактичний Render deploy не перевірені через відсутність GitHub CLI/налаштованих Render secrets.
- Специфікація: `docs/specs/labs/lab4-spec.md`
- Журнал: `ai/lab4.md`

## Реалізовано локально

- `.github/workflows/ci-cd.yml` містить PR quality gate та post-merge staging-to-production jobs; deploy і staging jobs залежать від успішних попередніх кроків.
- Conventional Commits перевіряються commitlint для commit-ів PR; blocking checks включають Prettier, YAML format, TypeScript build і наявні тести; Stryker не запускається в CI.
- SQLite file initialization, schema migrations та index creation розділені. Production app виконує ці кроки до відкриття HTTP listener.
- Staging seed із випадковими записами захищений перевіркою `DEPLOY_ENV=staging` і не викликається production start command.
- Production config заданий у `render.yaml` з Free Web Service, `autoDeploy: false`, ephemeral SQLite location і без persistent disk.
- Застосунок на Render слухає всі доступні мережеві інтерфейси; `GET /version` віддає raw plain-text `RENDER_GIT_COMMIT`.
- Доданий рівно один новий automated test для `/version`; наявні SQLite test fixtures використовують окремі setup операції migrations/indexes.
- Project spec, README, SQLite module README та цей audit оновлені.

## Виконані перевірки

<!-- prettier-ignore -->
| Перевірка | Результат |
| --- | --- |
| `npm run format:check` | Успішно. |
| `npx prettier --check .github/workflows/ci-cd.yml render.yaml` | Успішно. |
| `npm run build` | Успішно. |
| `npm test` | 22/22 тести пройшли; включно з одним новим тестом `/version`. |
| `git diff --check` | Успішно. |
| Локальний staging DB sequence | `db:init`, `db:migrate`, `db:indexes`, `db:seed:staging` виконались у тимчасовому каталозі; seed створив 3 users і 6 habits; каталог видалено автоматично. |
| Runtime `/version` smoke | Застосунок запущено з тимчасовою SQLite; HTTP `GET /version` повернув повний SHA, переданий через `RENDER_GIT_COMMIT`. |
| Зовнішня GitHub Actions execution | Не виконувалась у цьому локальному прогоні. |
| Render Blueprint/deploy/readiness | Не перевірені у реальному Render service. |

## Невідповідності та блокери

1. **GitHub branch protection не застосована з локального середовища.** GitHub CLI відсутній. Власник репозиторію має увімкнути вимогу PR для `main`, заборонити прямі push/bypass і вимагати status check `CI and CD / Required checks`; окреме approval не потрібно.
2. **Для production workflow потрібні зовнішні параметри.** У GitHub Actions Settings необхідно задати secret `RENDER_DEPLOY_HOOK_URL` і variable `RENDER_PRODUCTION_URL`. Їхні значення не запитувалися й не зберігалися в репозиторії.
3. **Render service ще не provisioned/verified.** Dashboard page contents недоступні агенту в поточному browser integration. Потрібно застосувати `render.yaml` у Render Dashboard, створити deploy hook і встановити його URL у GitHub Secret. Після цього перевірити перший deploy, Blue-Green readiness і `/version` із публічної мережі.

## Top ризики

- Render Free не має persistent disk; SQLite файл у production може зникнути після restart, spin-down чи redeploy. Власник вимог це обмеження прийняв для лабораторної.
- Якщо зовнішні branch protection/secrets/Render налаштування не завершені, файл workflow не може самостійно гарантувати блокування merge або виконання production deployment.
- Фактичний GitHub Actions hosted-runner і cloud Blue-Green deployment залишаються неперевіреними до першого реального PR/merge та Render deploy.

## Підсумок

Локальна реалізація готова для перевірки GitHub Actions. Повне завершення acceptance criteria лабораторної очікує конфігурації GitHub branch protection, GitHub Actions secret/variable та першого успішного Render deploy. Ці зовнішні дії не позначені як пройдені.
