# Лабораторна №4 — specification: CI/CD

## Статус документа

- Версія: 1.0
- Дата: 2026-12-19
- Власник вимог: користувач
- Статус: узгоджено для реалізації
- Стан реалізації: локально реалізовано, PR #4 workflow успішно пройшов; PR у стані open на час перевірки, post-merge production деплой очікує merge і зовнішньої перевірки Render/GitHub.
- Project spec: `docs/specs/project/spec.md`
- Вихідний драфт: `docs/specs/labs/lab4-spec-draft.md`
- DoD лабораторної: `standarts/dod/lab-dod.md`
- Журнал цієї лабораторної: `ai/lab4.md`
- ADR: `docs/adr/adr-009-managed-service-for-deployments.md`.

## Контекст лабораторної

Мета лабораторної — налаштувати CI/CD для DailyHabit. Pull request до `main` має проходити автоматичні перевірки до merge. Після merge GitHub Actions перевіряє той самий commit у тимчасовому staging-середовищі на GitHub Actions runner з окремою SQLite базою; лише після успіху запускає deploy цього commit у Render production через Render deploy hook.

Production має залишатися доступним під час прогріву нової версії за Blue-Green підходом. Render спрямовує трафік на нову версію лише після її готовності. Готовність визначається TCP readiness перевіркою Render після того, як застосунок завершив startup-міграції та почав слухати порт. Окремий `/health` endpoint не додається.

## Вхідні матеріали

- Узгоджений project spec: `docs/specs/project/spec.md`.
- Вихідний драфт: `docs/specs/labs/lab4-spec-draft.md`.
- Стандарт і шаблон: `standarts/spec-standard.md`, `standarts/templates/lab-spec-template.md`.
- Lab DoD і checklist: `standarts/dod/lab-dod.md`, `standarts/verification-checklist.md`.
- Уточнення власника вимог і журнал: `ai/lab4.md`.
- Рішення про сервісний деплой: `docs/adr/adr-009-managed-service-for-deployments.md`.
- Render platform references: [Deploys](https://render.com/docs/deploys), [Health Checks](https://render.com/docs/health-checks), [Deploy Hooks](https://render.com/docs/deploy-hooks), [Free instances](https://render.com/docs/free), [Environment variables](https://render.com/docs/environment-variables).

## Завдання

1. Налаштувати GitHub Actions для pull requests до `main` і push/merge у `main`.
2. Заборонити прямі push у `main`; merge дозволяти лише через PR після успішного проходження всіх required checks. Окремий review approval не потрібен.
3. Виконувати в CI наявні перевірки: `npm run format:check`, `npm run build`, `npm test`, а також перевірку Conventional Commits для кожного коміту PR через commitlint. Усі вони є блокуючими.
4. Не запускати Stryker у CI. Не додавати ESLint чи інший новий linter: окремого lint tool у наявній конфігурації немає, форматування перевіряє Prettier.
5. Після merge у `main` автоматично перевіряти production commit у тимчасовому staging-середовищі на GitHub Actions runner. Staging не має постійного URL чи сервісу в Render.
6. Для staging створювати окрему тимчасову SQLite базу; виконувати startup/schema migrations, створення індексів і окремий seed крок із випадковими тестовими даними. Усі кроки staging є блокуючими для production deploy. Тимчасове середовище й база мають очищатися після workflow.
7. Переконатися, що CI runner використовує лише тимчасові тестові/staging бази й не має доступу до production SQLite чи до будь-якої постійної staging/production бази. Render deploy hook є єдиним production deploy credential у GitHub Actions; SSH до production не використовувати.
8. Після успіху staging-міграцій, окремого кроку індексів і seed автоматично викликати Render deploy hook для того самого повного SHA. Очікувати підтвердження, що production розгорнув цей SHA; якщо readiness/deploy неуспішний, workflow завершується помилкою.
9. Налаштувати Render production як публічний Web Service на безкоштовному плані. Репозиторій містить `render.yaml`; секрети й платформні налаштування задаються у Render Dashboard та GitHub Actions Secrets, а не комітяться.
10. Використати Blue-Green deployment: поки нова production-версія прогрівається, стара версія продовжує приймати трафік. Новий інстанс не одержує трафік до успішного startup і TCP readiness check. Невдала нова версія не вважається production deploy success; попередня готова версія залишається активною.
11. Додати публічний `GET /version`, який повертає raw plain-text повний SHA фактично задеплоєного commit. На Render джерелом SHA є `RENDER_GIT_COMMIT`. Додати рівно один автоматизований тест для цього endpoint як погоджений виняток із заборони нових тестів.
12. Створити ADR про вибір сервісу для деплою за рішенням і аргументацією власника вимог.
13. Оновити project spec і README для нової operational поведінки, створити аудит лабораторної, вести окремий дослівний журнал і виконати Lab DoD.

## Scope

- GitHub Actions workflow для PR checks та post-merge staging-to-production flow.
- Required status checks і branch protection для `main`.
- Staging як тимчасовий deployment/startup verification процес у GitHub Actions із власною тимчасовою SQLite базою, без постійного staging сервісу.
- Startup schema/migration sequence з окремими кроками для таблиць/схеми, індексів та seed.
- Рандомізований seed лише для тимчасового staging; seed не виконується в CI PR workflow або production.
- Render Free production Web Service, `render.yaml`, secrets, deploy hook і Blue-Green readiness.
- ADR-009 про вибір сервісного деплою замість деплою з особистого ноутбука.
- Новий `GET /version` endpoint та один відповідний automated test.
- Оновлення `docs/specs/project/spec.md`, `README.md`, `docs/audits/lab4-audit.md`, `docs/specs/labs/lab4-spec.md` і `ai/lab4.md`.
- Перевірки форматування, збірки, наявних тестів, commitlint і staging/release flow.

## Out of scope

- Нові бізнес-функції DailyHabit, окрім службового `GET /version`.
- Нові автоматизовані тести, крім одного узгодженого тесту endpoint `/version`.
- Запуск Stryker або mutation score gate у CI.
- ESLint чи додавання окремого linter tool; застосовується наявна перевірка Prettier.
- Постійний staging сервер/URL або staging сервіс на Render.
- Платний Render план, persistent disk, платна БД або інші платні інфраструктурні сервіси.
- Гарантія збереження production SQLite даних між restart/redeploy. Власник вимог приймає втрату локального SQLite файлу на Render Free при restart, redeploy або spin-down.
- Seed production даних.
- SSH чи прямий доступ GitHub Actions до production host/database.
- Окремий HTTP health endpoint `/health`.
- Створення інших ADR, не запитаних власником вимог.
- Зміна спільного `standarts/verification-checklist.md`, шаблону або Lab DoD.

## Користувачі та сценарії

<!-- prettier-ignore -->
| Користувач/система | Сценарій |
| --- | --- |
| Автор pull request | Отримує результати форматування, build, наявних тестів і перевірки commit-повідомлень; merge можливий лише за зелених required checks. |
| Власник репозиторію | Не може напряму push у `main`; зміни потрапляють у гілку через PR. |
| GitHub Actions | Після merge запускає тимчасовий staging workflow на тому самому SHA та ізольованій тимчасовій БД; при будь-якому блокуючому failure не запускає production deploy. |
| Render production | Прогріває нову версію паралельно зі старою; перемикає трафік лише після успішного startup/TCP readiness. |
| Відвідувач сайту | Отримує доступ до production web service в інтернеті та може запитати задеплоєний SHA через `GET /version`. |

## Дані та сутності

### Commit і build

- Ідентифікатор release — повний Git SHA, який пройшов PR CI та staging workflow.
- Той самий SHA має бути переданий у Render deploy hook як конкретна revision; deploy latest commit без pinning SHA не відповідає вимозі.
- `/version` повертає повний SHA фактично запущеного commit, не SHA останньої гілки чи останнього CI run.

### Staging SQLite

- База є окремою для post-merge staging запуску та розміщується у тимчасовому каталозі GitHub Actions runner.
- Вона не містить production даних, знищується після staging workflow і не передається в Render.
- Seed створює випадкові тестові дані лише в цій базі, після успішної schema/migration та index операцій.

### Production SQLite

- Production продовжує використовувати SQLite.
- Render Free не підтримує persistent disk, тому файл на локальній файловій системі може бути втрачений при restart, redeploy або spin-down. Це обмеження прийняте власником вимог для лабораторної; збереження даних між deploy не є acceptance criterion.
- GitHub Actions не отримує шлях, файл, credentials або мережевий доступ до production БД. Доступ до Render обмежено deploy hook secret.
- Seed production заборонений.

## Модулі та межі відповідальності

- `.github/workflows/` — PR CI, перевірки комітів і post-merge staging-to-production orchestration.
- `render.yaml` — декларативна конфігурація Render Web Service і його команд; секрети не зберігаються у файлі.
- `src/backend/api-server/` — службовий маршрут `GET /version`.
- `src/backend/sqlite/` та startup scripts — виконання schema/migration й індексного кроку; ці кроки завершуються до початку приймання HTTP трафіку.
- staging seed script — додає тільки випадкові тестові записи у тимчасову staging DB; не викликається production start command.
- `README.md` — інструкції CI/deploy, потрібні secrets і обмеження Render Free.
- `docs/specs/project/spec.md` — задокументовані endpoint `/version` та operational обмеження.
- `docs/audits/lab4-audit.md` — фактичний результат аудиту відповідності після реалізації.
- `ai/lab4.md` — дослівний журнал лабораторної.

Напрямок доступу до бази не змінюється: тільки runtime SQLite module/процес застосунку працює зі своєю базою; GitHub Actions має доступ лише до своїх ephemeral test/staging DB файлів. Production deploy hook не є DB credential.

## Взаємодія модулів і основні потоки

### PR CI та merge gate

1. PR targeting `main` запускає GitHub Actions.
2. Workflow перевіряє кожне commit message PR на Conventional Commits через commitlint.
3. Окремі блокуючі jobs/steps виконують `npm run format:check`, `npm run build` і `npm test`.
4. Лише коли всі required checks успішні, GitHub дозволяє merge. Direct push у `main` вимкнено; окреме review approval не вимагається.
5. Stryker у цьому workflow не запускається.

### Post-merge staging та production deploy

1. Merge/push у `main` запускає deployment workflow для конкретного SHA.
2. Runner готує залежності й build із lock-файлом, створює нову тимчасову SQLite базу.
3. Блокуючий migration/schema step виконується першим.
4. Створення індексів — окремий блокуючий step.
5. Runner стартує staging app із цією базою; процес має успішно завершити migrations і відкрити HTTP порт.
6. Окремий seed step додає випадкові тестові дані в staging DB; seed не виконується раніше за migrations/index step і не доступний production start command.
7. Workflow перевіряє, що всі staging кроки завершилися успішно, а SHA відповідає `main` commit.
8. GitHub Actions викликає Render deploy hook із pinned повним SHA. Deploy hook URL зберігається тільки в GitHub Actions Secrets; auto-deploy, який міг би обійти workflow, вимкнено.
9. Render створює нову production версію паралельно зі старою. Поки новий процес не завершив startup migrations і не приймає TCP з'єднання на налаштованому порту, він не отримує production трафік.
10. Workflow перевіряє публічний `GET /version` до отримання очікуваного SHA. Якщо Render не активував цей SHA у визначений workflow timeout або deploy неуспішний, job завершується помилкою; попередня готова версія лишається активною.
11. Незалежно від успішного/невдалого workflow staging DB і тимчасові файли видаляються.

### API `GET /version`

- Метод/маршрут: `GET /version`.
- Доступ: публічний, без авторизації.
- Успіх: `200 OK`, тіло — лише повний SHA фактично задеплоєного commit у plain text.
- На Render SHA береться з `RENDER_GIT_COMMIT`.
- Маршрут не повертає інші змінні середовища, секрети, конфігурацію чи DB дані.

## Функціональні вимоги

1. GitHub Actions запускає блокуючі required checks для PR до `main`.
2. GitHub repository branch protection забороняє прямі push і merge до успішного завершення усіх required checks.
3. Commitlint перевіряє кожне commit message, яке входить до PR; перевірки лише PR title недостатньо.
4. Workflow використовує наявні package scripts `npm run format:check`, `npm run build`, `npm test`; не додає ESLint чи Stryker.
5. Merge у `main` автоматично запускає ephemeral staging і далі production deployment; користувач не повинен вручну запускати release.
6. Staging використовує той самий повний commit SHA, що й production deploy, та окрему тимчасову SQLite БД.
7. Schema/table migrations, створення індексів і seed є окремими, упорядкованими кроками. Помилка кожного кроку блокує всі наступні кроки.
8. Seed у staging створює випадкові тестові записи й виконується тільки після migrations та index step. Seed не виконується у PR CI чи production.
9. CI runner не читає/змінює production DB та не має секретів доступу до неї. Єдиний production-дозвіл workflow — мінімально потрібний Render deploy hook secret.
10. Жоден GitHub Actions job не використовує SSH для підключення до production host.
11. Render production auto-deploy не повинен обходити перевірки Actions; deploy запускає post-merge workflow після staging success і пінить commit SHA.
12. Blue-Green warmup є окремим deployment phase: стара версія обслуговує трафік, поки нова проходить startup і readiness.
13. Трафік спрямовується на нову production версію лише після успішної TCP readiness перевірки. Новий `/health` endpoint не додається.
14. Невдалий startup/readiness не може бути позначений як успішний release та не має спрямовувати трафік на нездорову нову версію.
15. `/version` повертає публічно повний SHA поточного задеплоєного commit як raw plain-text response.
16. У проєкті є рівно один новий automated test для `/version`; інші нові тести цієї лабораторної не додаються.
17. Project spec і README описують новий release flow, endpoint, secrets/configuration та відомі обмеження безкоштовного Render.
18. Після реалізації створюється audit із фактичними результатами, а не припущеннями про виконані deploy.

## Нефункціональні вимоги

- Усі CI та staging кроки відтворювані через lock-файл і pinned commit SHA.
- Усі jobs, що впливають на merge або подальший deploy, є blocking; окремих неблокуючих quality/deploy jobs не вводити. Blue-Green прогрів — паралельна фаза роботи нової інстанції, а не неблокуючий CI gate.
- Тимчасові DB, staging seed data та артефакти очищаються гарантовано після workflow.
- Секрети Render не комітяться, не виводяться в логи й не передаються командам, які не виконують deploy.
- Render service слухає `PORT` і мережевий інтерфейс, доступний Render load balancer; локальний loopback bind недостатній для публічного Web Service.
- У production безкоштовного Render з SQLite persistence не гарантується: дані можуть зникнути після restart/redeploy/spin-down. Це документований і прийнятий ризик, а не дефект CI.
- Відсутність persistent disk не означає відсутність Blue-Green routing; вимога цієї лабораторної — не передавати трафік новому процесу до readiness, а не гарантувати збереження DB.

## API й помилки

### `GET /version`

- `200 OK` із raw plain-text повним Git SHA для фактично активної версії.
- Endpoint публічний.
- Один автоматизований test перевіряє status, content type/body format і відповідність налаштованого/deployed SHA.

### CI/CD помилки

- Будь-яка помилка format, build, test або commitlint позначає відповідний required check як failed і блокує merge.
- Будь-яка помилка staging migration, index, app startup або seed позначає staging gate як failed і не запускає production hook.
- Невдалий Render deploy/readiness або невідповідність SHA у `/version` позначає production workflow як failed; це не може бути позначено як успішний release.
- Секрети, deploy hook URL і production DB details не потрапляють у workflow output.

## Очікувана структура

- `.github/workflows/` — workflow файли для PR CI та post-merge deploy orchestration.
- `render.yaml` — Render Web Service configuration без секретних значень.
- `src/backend/api-server/` — `GET /version`.
- `src/backend/sqlite/` — startup schema/migrations та окремий index initialization step.
- `src/backend/sqlite/` або визначене під час реалізації deployment tooling розташування — окремий seed script для staging; його виклик має бути явним і забороненим для production.
- `test/` — один test для `/version`; наявні тестові файли не розширювати іншими новими тестами цієї лабораторної.
- `docs/specs/project/spec.md` — оновлена product/operational specification.
- `docs/specs/labs/lab4-spec.md` — ця затверджена специфікація.
- `docs/audits/lab4-audit.md` — аудит фактичної структури, конфігурації та прогонів.
- `ai/lab4.md` — дослівний журнал діалогу цієї лабораторної.
- `README.md` — CI, staging, Render setup, secrets та доступні команди.
- `package.json` і lock-файл — лише необхідні scripts/dependencies після погодження; не додавати linter чи зайві тестові пакети.

## Acceptance criteria

- [ ] `.github/workflows/` запускає PR checks для цільової гілки `main` та deployment workflow для merge/push у `main`.
- [ ] Branch protection забороняє прямі push та merge без успішних required checks; окремий review approval не є умовою.
- [ ] Required checks охоплюють кожне PR commit message через commitlint, `npm run format:check`, `npm run build`, `npm test`.
- [ ] `npm run test:mutation`/Stryker не запускається в CI; ESLint та інший новий linter не додаються.
- [ ] CI runner використовує тільки тимчасові DB і не має доступу до production/staging persistent DB.
- [ ] Після merge staging створюється ephemeral у GitHub Actions без зовнішнього постійного URL та власної Render service.
- [ ] Staging міграції, створення індексів і seed є незалежними впорядкованими blocking steps; будь-який failure блокує production deploy.
- [ ] Seed додає випадкові test records лише в ephemeral staging DB, виконується після migrations/indexes, ніколи не запускається у production.
- [ ] Успішний staging workflow deploy-ить у Render той самий повний SHA через захищений deploy hook; не deploy-ить latest HEAD замість перевіреного commit.
- [ ] У Render auto-deploy не може обійти GitHub Actions gate; deploy hook secret зберігається поза Git.
- [ ] Production є публічним Render Free Web Service; його локальний SQLite-файл не має заявленої гарантії збереження між restart/redeploy/spin-down.
- [ ] Blue-Green прогрів проходить без перемикання трафіку з попередньої версії до TCP readiness нової версії; помилка нової версії не позначається як успішний deploy.
- [ ] Порт відкривається після успішних schema/migration/index кроків; окремого `/health` endpoint немає.
- [ ] `GET /version` публічно повертає raw full SHA фактично задеплоєного commit; є рівно один новий автоматизований тест цього endpoint.
- [ ] Workflow перевіряє `/version` після deploy і підтверджує збіг фактичного production SHA з перевіреним SHA.
- [ ] README і project spec документують фактичні GitHub/Render конфігурації, команди, secrets, DB isolation, безкоштовне обмеження втрати SQLite даних і Blue-Green поведінку.
- [ ] `docs/audits/lab4-audit.md` створений після перевірок і містить лише перевірені результати, blockers і невиконані перевірки.
- [ ] Тимчасові бази/дані/артефакти не залишаються у Git diff.
- [ ] Уточнюючих питань до власника вимог не залишилося; ADR-009 створено на основі наданого рішення й аргументів.

## Verification plan

<!-- prettier-ignore -->
| Перевірка | Команда/процедура | Очікуваний результат / застосовність |
| --- | --- | --- |
| Format check | `npm run format:check` | Усі змінені й застосовні файли відповідають Prettier. |
| Build | `npm run build` | TypeScript збирається без помилок. |
| Existing tests | `npm test` | Усі наявні unit/integration/e2e/smoke тести проходять; тести, що використовують SQLite, користуються окремими тимчасовими файлами. |
| Commitlint gate | PR із кількома commit messages, включно з одним навмисно некоректним у локальному/тестовому workflow контексті | Кожне повідомлення перевіряється; некоректне блокує PR. Не створювати тестовий невідповідний commit у production `main`. |
| Branch policy | GitHub repository settings і тестовий PR | Direct push у `main` заборонений; merge вимкнений при failed/missing required check. |
| Staging migrations | Post-merge workflow на тестовому/цільовому SHA з окремою temp SQLite DB | Startup/schema migrations проходять до listen; помилка завершує job і блокує наступні кроки. |
| Index step | Окремий staging workflow step | Створення індексів видно як окремий крок; failure блокує seed і production deploy. |
| Seed step | Окремий staging step після migrations/indexes | Додаються випадкові тестові дані лише в тимчасову DB; cleanup виконується при успіху/помилці. |
| DB boundary | Перевірити workflow env/secrets, scripts, logs і локальні артефакти | У runner немає production DB connection/path/credential; deploy hook використовується лише для deploy; жодної SSH-команди немає. |
| Release flow | Merge тестового/цільового commit у `main` після green PR checks | Ephemeral staging виконується до deploy hook; production trigger містить повний перевірений SHA. |
| Render Blue-Green/readiness | Render deploy history/events і production доступ під час deploy | Стара версія лишається активною до readiness нової; при помилці readiness нова не одержує трафік. |
| Version endpoint | Один automated test і зовнішній HTTP GET до Render після успішного deploy | Статус 200, raw full SHA збігається з очікуваним commit та `RENDER_GIT_COMMIT`. |
| Public service | Відкрити production URL і `/version` з публічної мережі | Production доступний з інтернету; секрети та DB деталі не віддаються. |
| Documentation/audit | Зіставити README, project spec, lab spec, workflow і фактичний Render setup; виконати Lab DoD | Документи відображають реальний стан; audit не заявляє непроведених перевірок. |
| Final repository checks | `git diff --check`, `npm run format:check`, `npm run build`, `npm test` | Немає whitespace errors; зміни чисті; усі застосовні локальні checks проходять. |

`npm run test:all` не є CI merge gate цієї лабораторної, оскільки запускає Stryker. Його можна запускати поза CI, якщо це потрібно для наявних лабораторних процедур; результати не впливають на merge/deploy gate.

## Результат аудиту

Аудит реалізації записано у `docs/audits/lab4-audit.md`. Локально пройшли format, YAML formatting, build, 22 тести, diff check і staging DB setup/migration/index/seed sequence. GitHub Actions hosted workflow, branch protection, Render Blueprint/deploy hook, Blue-Green rollout і зовнішній `/version` ще не перевірені. Аудит позначає ці cloud кроки як blockers, не як успішні перевірки.

Критичний відомий ризик, прийнятий власником вимог: Render Free не надає persistent disk; SQLite дані на локальній файловій системі можуть зникнути після restart/redeploy/spin-down. У разі вимоги збереження production даних рішення потрібно переглянути окремо, але це не блокує цю лабораторну.

## Уточнюючі питання

Усі уточнюючі питання отримали відповіді власника вимог; невирішених питань немає. Основні зафіксовані рішення:

- GitHub Actions; `main` захищена від прямого push; merge після required checks, окремі approvals не потрібні.
- Блокуючі PR checks: Prettier, build, `npm test`, commitlint для кожного commit PR; Stryker не запускається у CI.
- Після merge ephemeral staging у GitHub Actions, окрема SQLite; migrations, окремий index step та random seed окремі блокуючі кроки.
- Seed staging дозволений тільки після migrations/indexes; seed production заборонений.
- Production deploy автоматично запускається через Render hook після успішного staging; deploy має бути pin-ений на той самий SHA.
- Production — публічний Render Free Web Service; відсутність persistent disk та втрата SQLite даних при restart/redeploy прийняті.
- Blue-Green прогрів: стара версія лишається live до readiness нової; Render TCP check, без `/health`.
- `/version` — публічний endpoint із raw plain-text повним SHA; додати рівно один automated test.
- ADR-009 про сервісний деплой створено на підставі наданого користувачем рішення; його майбутня переоцінка залишається за власником.

## ADR та журнал розмови

ADR-009 документує надане власником рішення використовувати сервіс для деплою замість особистого ноутбука та причини вибору: навчитися новому, обрати простіший спосіб і краще відповідати лабораторній. Запис розміщений у `docs/adr/adr-009-managed-service-for-deployments.md` та внесений до індексу `docs/adr/README.md`. Інші архітектурні рішення не додавати без прямої вказівки власника вимог.

Увесь доступний текст розмови, включно з вихідним драфтом, питаннями, відповідями та поточними уточненнями, записується дослівно у `ai/lab4.md`. Подальші повідомлення щодо Lab 4 також додавати до журналу дослівно. Не включати секрети/токени, якщо вони згодом з'являться; замість значення позначити факт вилучення секрету.

## DoD

Виконати `standarts/dod/lab-dod.md` для лабораторної №4:

- [ ] README та project/lab specs актуальні й узгоджені.
- [ ] Створений і актуальний `docs/audits/lab4-audit.md`.
- [ ] Дослівний журнал збережений у `ai/lab4.md`.
- [ ] Усі питання або отримали відповідь, або явно відкладені власником вимог.
- [ ] PR required checks, branch protection і commitlint перевірені.
- [ ] Staging workflow використовує окрему тимчасову DB із cleanup.
- [ ] Migrations, index creation і seed відокремлені та блокують наступні кроки.
- [ ] Production deploy відбувається лише після успішного staging і для того самого SHA.
- [ ] GitHub Actions не має production DB доступу та не використовує SSH.
- [ ] Render Blue-Green readiness і `/version` перевірені; є рівно один новий endpoint test.
- [ ] Render Free SQLite data-loss limitation задокументована й не прихована.
- [ ] Format, build, existing tests, `git diff --check` пройшли; cloud steps мають фактичні результати або чітко позначені blockers.
- [ ] Git diff не містить тимчасових DB, секретів або незапланованих файлів.
- [ ] Коміти відповідають Conventional Commits; коміти агента містять Copilot co-author trailer.
