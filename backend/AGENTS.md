## Database and Migration Standards

- Generate Django migrations using `python manage.py makemigrations`.
- Prefer standard Django ORM migration operations over raw SQL.
- Never manually construct migration files or introduce hand-written SQL migration logic when Django's migration framework can express the change.
- Do not introduce database-specific SQL, stored procedures, or procedural migration blocks as a shortcut.
- All project migrations must remain compatible with both supported database environments:
  - SQLite for local development.
  - PostgreSQL for production.
- Never assume that successful migration testing on one database guarantees compatibility with the other.
- Before introducing any database-specific migration operation, establish that a portable Django solution is not reasonably possible.
- If database-specific SQL is genuinely unavoidable, explain why, present the proposed approach, and obtain approval before implementing it.
- Never introduce data-conversion migrations, schema-repair migrations, or migration workarounds to compensate for an incorrectly designed initial schema when the project can establish the correct schema directly.
- Ensure model changes, migration state, dependencies, and database schema remain consistent.
- Validate migrations on SQLite and PostgreSQL where practical.
- Never modify Django or third-party package migrations.

These rules apply to all coding agents and all backend feature work, not only account-related migrations.