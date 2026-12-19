# Перформанс-звіт №001

- Дата: 2026-12-19.
- Середовище: локальний ноутбук, Node.js 26.15.0, k6 v2.4.0, Chrome for Testing 159.0.8154.112, Lighthouse 13.9.1.
- База: окрема тимчасова SQLite для кожного повтору; `.local/` не комітиться.
- Production Render не запускався й не навантажувався.
- Повнота baseline: 5 повторів × 1/5/10 VU × 2 хв; 15 запусків у `.local/lab5/k6/baseline-1797704048985/`.
- Агрегація: `aggregate.json`, окремі k6 JSON/LOG для кожного run.

## Lighthouse

### Стартова сторінка

- Mobile: Performance 1.00, FCP/LCP/Speed Index 842 мс, TBT 24.5 мс, CLS 0.
- Desktop: Performance 1.00, FCP/LCP 234 мс, Speed Index 342 мс, TBT 11.5 мс, CLS 0.
- Проблеми: недостатній контраст для текстових елементів, відсутній `meta description`, неконсолідований cache TTL, затримка документу/render-blocking insights, відсутній favicon (`favicon.ico`) у console; unminified CSS очікуване заощадження 2 КіБ.

### Сторінка звичок після входу

- Navigation performance metrics Lighthouse для snapshot не застосовні; поле `performance` позначено `null`, а не 0.
- Mobile і desktop мають Accessibility 0.96, Best Practices 1.00, SEO 0.75.
- Показові проблеми: недостатній контраст у dashboard-текстах і лічильнику; назви видимих кнопок виконання не повністю узгоджені з `aria-label`; відсутній `meta description`.

## k6 baseline

Усі повтори без помилок запитів і failed checks. Нижче наведені медіани медіан p50/p95/p99 між п’ятьма повторами; у дужках — min/max p95 по повторах.

|  VU | Endpoint       | p50, мс |                   p95, мс | p99, мс |
| --: | -------------- | ------: | ------------------------: | ------: |
|   1 | register       |  80.858 |    84.766 (83.422–91.627) |  90.727 |
|   1 | login          |  43.189 |    49.131 (47.090–64.542) |  52.171 |
|   1 | habits list    |   1.040 |       1.808 (1.617–2.471) |   2.585 |
|   1 | create habit   |   4.611 |      6.203 (5.432–18.613) |   7.886 |
|   1 | complete habit |   4.488 |       5.768 (5.493–5.998) |   6.167 |
|   1 | delete habit   |   4.277 |       5.512 (5.168–6.498) |   5.649 |
|   5 | register       | 162.909 | 236.294 (232.798–309.832) | 258.611 |
|   5 | login          | 183.148 | 354.966 (354.065–428.305) | 396.744 |
|   5 | habits list    |  19.857 | 122.000 (121.460–143.024) | 138.343 |
|   5 | create habit   |  50.300 |    61.994 (61.347–76.651) |  67.634 |
|   5 | complete habit |   8.433 |    14.452 (13.951–16.417) |  23.537 |
|   5 | delete habit   |  15.505 |    17.912 (17.685–20.192) |  26.716 |
|  10 | register       | 250.097 | 436.572 (432.073–518.078) | 560.261 |
|  10 | login          | 386.708 | 763.919 (761.284–823.397) | 816.476 |
|  10 | habits list    |  44.218 | 304.660 (303.040–350.195) | 343.308 |
|  10 | create habit   |  64.629 |   88.995 (87.849–106.505) | 170.377 |
|  10 | complete habit |  18.549 |    38.534 (36.929–48.642) |  96.421 |
|  10 | delete habit   |  35.977 |    45.572 (41.780–51.529) |  90.927 |

## Пропускна здатність і розкид

Медіана request throughput по повторах: 3.270 req/s при 1 VU, 13.897 req/s при 5 VU, 23.726 req/s при 10 VU. Request failure rate і failed checks = 0 для всіх 15 запусків.

Найбільш чутливі до навантаження: auth `register`/`login`, потім читання `GET /api/habits` та create habit. Різниця 1→10 VU для медіанного p95: register ~436 мс проти ~85 мс, login ~764 мс проти ~49 мс, list ~305 мс проти ~1.8 мс. Це реальна ознака bottleneck під локальною цільовою load-моделлю.

## SQLite

Аналізована БД містила 685 users і 0 habits. Індекс `habits_user_id` існує.

- `users.findByNickname`: `SEARCH users USING sqlite_autoindex_users_1 (nickname=?)`.
- `users.findById`: `INTEGER PRIMARY KEY` lookup.
- `habits.clearFutureCompletionDates`/`listByOwner`: пошук за `habits_user_id`; list additionally use temp B-tree для `ORDER BY last_completion ASC, id ASC`.
- 250-семпловий локальний SELECT bench: nickname p95 0.030 мс/p99 0.059 мс, ID p95 0.019 мс/p99 0.028 мс, list p95 0.014 мс/p99 0.022 мс.

SQLite показує коректні індекси для основних owner/nickname шляхів. `listHabits` має temp B-tree через сортування, але це невеликий локальний час порівняно з auth scrypt; ця ознака потребує повтору після значного fixture-наповнення перед висновком, що SQLite є головним bottleneck.

## Попередні кандидати для рішення власника

Подаються без архітектурного рішення й без створення ADR:

1. Кандидат `auth`: `register` і `login` мають найбільший абсолютний p95/p99 і чітке сповільнення при 5/10 VU. Екстракція як окремої бібліотеки можлива лише якщо рішення користувача підтверджує межу й мету.
2. Кандидат `sqlite`/`habits list`: найбільший локальний SQL risk — temp B-tree сортування; але поточний microbenchmark не виділяє SQL як домінуючу проблему порівняно з auth.
3. Кандидат `logic`/habits flow: mutation list/create/delete швидші за auth але можуть накопичувати I/O через логіку owner checks; це другорядний кандидат до CPU profile.

Фінальний вибір модуля залишено власнику вимог.

## Відтворення

- Повний baseline: `npm run perf:k6`.
- Агрегація: `npm run perf:summarize -- .local/lab5/k6/baseline-1797704048985`.
- DB: `npm run perf:db -- <sqlite-file>`.
- Lighthouse: `npm run perf:lighthouse`.
- CPU profile: `npm run perf:profile`.

Справжність вимірів підтверджена локальним k6 output і raw summaries; жодне порівняння до/після ще не виконане.

## CPU profile

Профіль отримано одним локальним 5-VU прогоном на 2 хв; raw file: `.local/lab5/k6/profile-1797705912993/repeat-1/cpu-profile/CPU.20261219.204513.35816.0.001.cpuprofile`.

- 110995 узагальнених hit counts у профілі.
- `scryptSync` node:internal crypto — 20249, друге місце серед активних функцій після `(idle)`.
- SQLite `run` — 2976; SQL `sql`/`get` — 164/92.
- `register` logic — 96; `authenticate` — 16; Pino JSON/logging — 17+18.

CPU profile підтверджує, що найбільш ймовірний bottleneck — парольна crypto у auth (`scryptSync`) та пов’язаний register/login flow, а не SQLite/index lookup.

## Порівняння після винесення auth

Пост-прогін: 5 повторів × 1/5/10 VU × 2 хв у `.local/lab5/k6/baseline-1797712918425/`; жодних failed requests/checks.

|  VU |           auth register p95 |              auth login p95 |             habits list p95 |                 create p95 | throughput baseline→post |
| --: | --------------------------: | --------------------------: | --------------------------: | -------------------------: | -----------------------: |
|   1 |   84.766→99.149 ms (+17.0%) |   49.131→63.717 ms (+29.7%) |     1.808→2.386 ms (+31.9%) |     6.203→6.646 ms (+7.1%) |        3.270→3.256 req/s |
|   5 | 236.294→274.502 ms (+16.2%) | 354.966→402.119 ms (+13.3%) | 122.000→136.673 ms (+12.0%) |  61.994→69.138 ms (+11.5%) |      13.897→13.644 req/s |
|  10 | 436.572→523.773 ms (+20.0%) |  763.919→824.609 ms (+7.9%) | 304.660→340.151 ms (+11.6%) | 88.995→105.700 ms (+18.8%) |      23.726→22.815 req/s |

Висновок для bottleneck: auth-виклик не прискорився. На цільових 10 VU register і login p95 зросли відповідно на 20.0% і 7.9%; інші endpoints теж дещо гірші. Через це перевірка не підтверджує покращення bottleneck від package boundary; у поточній реалізації винос auth не є performance fix і регресій не можна приховати.

## Lighthouse після виправлення

Повторний run: `.local/lab5/lighthouse/run-1797714877710/`.

- Mobile/desktop старт: Performance 1.00 або 1.00; FCP/LCP mobile 795 мс; desktop 220 мс.
- Екран звичок: Accessibility/Best Practices/SEO/Agentic Browsing усі 1.00 у mobile і desktop; колишні color-contrast і label-content-name-mismatch findings зникли.
- Meta description тепер покриває baseline SEO finding; favicon відсутність усунута.
- CSS було зменшено з 9779 до 7723 байт; остаточний rerun підтвердив відсутність console/meta/contrast findings на звичковому snapshot.
