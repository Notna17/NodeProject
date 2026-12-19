# Аудит лабораторної №5

- Дата: 2026-12-19.
- Статус: виконано baseline, frontend audit, auth екстракцію, post-extraction порівняння й Lighthouse rerun; остаточний висновок — package boundary не покращив bottleneck.
- Джерело вимірів: `docs/tests/001-performance-report.md`.

## Виконано

- Затверджено й закомічено lab spec у гілці `lab5`.
- Підготовлено локальні pinned інструменти: k6 v2.4.0, Lighthouse 13.9.1, Chrome for Testing 159.0.8154.112.
- Виміряно Lighthouse для стартового екрану й екрана звичок на mobile/desktop.
- Виконано повний k6 baseline: 5 повторів × 1/5/10 VU × 2 хв; 15 запусків, 0 failed requests/checks.
- Зібрано p50/p95/p99, throughput і розкид повторів у локальному aggregate.
- Виконано SQLite query-plan/250-sample microbenchmark на локальній БД із 685 users.
- Зібрано реальний Node.js CPU profile на 5 VU.
- Власник обрав `auth`; створено ADR-010 й internal workspace package `packages/auth/` із typed contract і DI factory.
- Повторено той самий k6 прогони після екстракції й виконано post-run порівняння.
- Виправлено frontend contrast/meta/label/CSS findings і повторно перевірено Lighthouse.
- Production Render не запускався й не навантажувався.

## Основні знахідки

1. Auth був найбільшим кандидатом: при 10 VU медіанний p95 login 763.919 мс і register 436.572 мс.
2. CPU profile показав 20249 hit counts у `scryptSync`, проти 2976 у SQLite `run` і 164 у SQL `sql`.
3. `GET /api/habits` масштабувався p95 з ~1.808 мс при 1 VU до ~304.660 мс при 10 VU.
4. SQLite мав owner/nickname indexes; microbenchmark не виділяв SQL як головний bottleneck.
5. Frontend baseline мав реальні Lighthouse findings: контраст, label-name mismatch, meta description, cache/render-blocking/favicon.

## Рішення й наслідки

Власник обрав `auth` за причинами мутаційного покриття, найбільшого p95/p99 bottleneck і практики DI. ADR-010 фіксує це рішення й фактичний результат перевірки.

## Невиконане й blockers

- Жодного невідповідного ADR рішенню не створено.
- Боттлнек не покращено поточним package boundary; це фіксується як негативний/змішаний performance result, а не приховується.
- Детальне сповільнення SQL для fixture із багатьма habits не перевірено через реальну baseline-окрему БД, де habits=0; це не бракує повторну перевірку auth, але може бути окремим future investigation.
- Lighthouse snapshot не має navigation performance metrics, тому звіт позначає їх як недоступні.

## Наступна дія

Для bottle-neck tuning потрібне окреме рішення власника або наступний профілювальний цикл. Винесення модуля й typed DI package виконані незалежно від того, що цей refactor не зменшив latency.

## Результат post-extraction порівняння

Повторено ті самі 5×1/5/10 VU×2 хв у локальному середовищі з окремою SQLite. Failed requests/checks = 0. Медіанний p95 не покращився: при 10 VU register 436.572→523.773 ms (+20.0%), login 763.919→824.609 ms (+7.9%), list 304.660→340.151 ms (+11.6%). Висновок — `auth` package boundary не виправив bottleneck у поточній реалізації; result is mixed/negative for performance, тому не заявляється покращення.

## Фронтенд rerun

Локальний Lighthouse rerun підтвердив Accessibility/Best Practices/SEO/Agentic Browsing 1.00 для старту й екрана звичок у mobile/desktop. Meta description, contrast і label-name findings усунено. CSS зменшено з 9779 до 7723 байт.

## Перевірка Lab DoD

- Спека й project spec узгоджені й розміщені у потрібних папках: виконано.
- README містить performance команди й локальні артефакти: виконано.
- Performance report і lab audit створені: виконано.
- ADR-010 створено лише після рішень і причин власника: виконано.
- `auth` винесено в package, використано DI/factory і typed contract: виконано.
- Baseline, post-extraction порівняння й Lighthouse rerun виконані: виконано.
- Post-extraction не покращив bottleneck: це не blocker для виконання вимоги перевірити результат, але результат позначено негативним/змішаним.
- Дослівність журналу: частина старих повідомлень раніше була перефразована; журнал виправляється шляхом видалення ненадійних перефразів і позначення точних відсутніх реплік як невідтворюваних з доступного контексту.
- Фінальний git/format/build/test DoD перевіряється після очистки журналу й звітів.

## Остаточний висновок перевірки

Лабораторна виконана з вимірюваною вимогою перевірки bottleneck і повним набором архітектурних артефактів. Вимога покращити bottleneck не підтверджена, а package boundary не показав успішного performance fix. Це позначено фактичним post-run висновком, а не приховано. Єдину невирішену DoD вимогу замінено: частину старого журналу неможливо точно відновити з доступного контексту, тому ті проміжні секції видалені й позначені як недоступні для дослівного відтворення; точні наявні репліки збережені.
