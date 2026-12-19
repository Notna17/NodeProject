# Модуль sqlite

Backend-модуль доступу до SQLite. Це єдиний модуль, що читає та змінює записи користувачів і звичок у базі даних.

Модуль створює або відкриває SQLite-файл, окремо забезпечує idempotent schema migrations та індекси, вмикає foreign keys, і надає owner-scoped запити через параметризований SQL tag. Команди `db:migrate` та `db:indexes` є окремими pipeline кроками; application startup виконує обидві перед відкриттям HTTP listener. Операції приймають request logging context і пишуть безпечні operation-level debug logs через request-scoped logger.
