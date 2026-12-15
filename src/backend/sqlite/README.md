# Модуль sqlite

Backend-модуль доступу до SQLite. Це єдиний модуль, що читає та змінює записи користувачів і звичок у базі даних.

Модуль відкриває наявний файл, ініціалізує схему та foreign keys, і надає owner-scoped запити через параметризований SQL tag. Операції приймають request logging context і пишуть безпечні operation-level debug logs через request-scoped logger.
