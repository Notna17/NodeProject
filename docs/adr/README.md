# Архітектурні рішення (ADR)

Усі прийняті архітектурні рішення зберігаються у цій папці, окремим файлом на рішення, за шаблоном `standarts/templates/adr-template-madr.md`.

ADR-записи створюються лише за прямою вказівкою користувача на основі рішень і причин, які він надав. Створені ADR:

- [ADR-004: Вибір SQLite для бази даних](adr-004-sqlite-database.md)
- [ADR-005: Мінімальний frontend замість CLI](adr-005-minimal-frontend.md)
- [ADR-006: RequestContext для передавання залежностей](adr-006-request-context.md)
- [ADR-007: Робота з базою даних без ORM](adr-007-without-orm.md)
- [ADR-008: E2E-тестування без браузерної залежності](adr-008-e2e-testing-without-browser-dependency.md)
- [ADR-009: Використання сервісу для деплою](adr-009-managed-service-for-deployments.md)
- [ADR-010: Винесення auth-модуля в окремий package/module](adr-010-extract-auth-module.md)
