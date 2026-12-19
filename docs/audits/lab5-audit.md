# Аудит лабораторної №5

- Дата: 2026-12-19.
- Статус: baseline виміряно; рішення про модуль ще не прийнято власником; екстракція й порівняння до/після не виконані.
- Джерело вимірів: `docs/tests/001-performance-report.md`.

## Виконано

- Затверджено та закомічено lab spec у гілці `lab5`.
- Підготовлено локальні pinned інструменти: k6 v2.4.0, Lighthouse 13.9.1, Chrome for Testing 159.0.8154.112.
- Виміряно Lighthouse для стартового екрану й екрана звичок на mobile/desktop.
- Виконано повний k6 baseline: 5 повторів × 1/5/10 VU × 2 хв; 15 запусків, 0 failed requests/checks.
- Зібрано p50/p95/p99, throughput і розкид повторів у локальному aggregate.
- Виконано SQLite query-plan/250-sample microbenchmark на локальній БД із 685 users.
- Зібрано реальний Node.js CPU profile на 5 VU.
- Production Render не запускався й не навантажувався.

## Основні знахідки

1. Auth є найсильнішим кандидатом: при 10 VU медіанний p95 login 763.919 мс і register 436.572 мс.
2. CPU profile показує 20249 hit counts у `scryptSync`, проти 2976 у SQLite `run` і 164 у SQL `sql`.
3. `GET /api/habits` масштабує p95 з ~1.808 мс при 1 VU до ~304.660 мс при 10 VU.
4. SQLite має owner/nickname indexes; microbenchmark не виділяє SQL як головний bottleneck.
5. Frontend має реальні Lighthouse findings: контраст, label-name mismatch, meta description, cache/render-blocking/favicon issues.

## Кандидати й рішення

Для вибору власника надано три кандидатні межі: `auth`, `sqlite/habits`, `logic/habits flow`. Поточні докази сильніше підтримують `auth`, але модуль не обирається агентом і ADR не створюється до рішення власника.

## Невиконане й blockers

- Модуль і формулювання ADR чекають рішення власника.
- Екстракція, повторне вимірювання й порівняння до/після чекають вибору модуля.
- Справжній CPU profile отримано; детальне сповільнення SQL для fixture із багатьма habits не перевірено через реальну baseline-окрему БД, де habits=0.
- Не є blocker вимог: Lighthouse snapshot не має navigation performance metrics, тому звіт позначає їх як недоступні.

## Наступна дія

Не змінювати архітектуру самостійно. Власник переглядає evidence і називає один модуль плюс причини; потім створюється ADR і один внутрішній пакет із DI/типізованим контрактом.
