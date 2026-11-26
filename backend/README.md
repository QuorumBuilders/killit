# Killit backend

Django 5.2 LTS, Django REST Framework, drf-spectacular, and PostgreSQL through
psycopg 3. Supabase hosts PostgreSQL; Django owns users and authentication.

The scaffold contains a custom `core.User` extending `AbstractUser`, Django's
admin, a versioned health endpoint, OpenAPI documentation, and automated tests.

## Structure

```text
backend/
├── config/
│   ├── __init__.py
│   ├── asgi.py
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── core/
│   ├── migrations/
│   │   ├── __init__.py
│   │   └── 0001_initial.py
│   ├── __init__.py
│   ├── admin.py
│   ├── apps.py
│   ├── models.py
│   ├── tests.py
│   ├── urls.py
│   └── views.py
├── manage.py
├── pyproject.toml
├── uv.lock
├── .env.example
├── .gitignore
└── README.md
```

Project settings live in `config/settings.py`. Applications are top-level
packages and own their migrations and tests.

## Setup

Install Python 3.12 or newer and [uv](https://docs.astral.sh/uv/getting-started/installation/).
Create a Supabase project and obtain its PostgreSQL connection details from the
dashboard's **Connect** dialog.

From the repository root:

```sh
cd backend
uv sync --locked
cp .env.example .env
```

On PowerShell, use `Copy-Item .env.example .env` for the copy step.

Generate a Django secret:

```sh
uv run python -c "import secrets; print(secrets.token_urlsafe(64))"
```

Put it in `DJANGO_SECRET_KEY` in `.env`, then fill in `DB_NAME`, `DB_USER`,
`DB_PASSWORD`, and `DB_HOST`. Database fields and the secret are required.
Existing process environment variables take precedence over `.env`.

```sh
uv run python manage.py check
uv run python manage.py migrate
uv run python manage.py createsuperuser
uv run python manage.py runserver
```

The custom user model is declared in the initial migration and must be available
before the first `migrate`. The admin is at `http://127.0.0.1:8000/admin/`.

## Supabase PostgreSQL connections

All modes use `django.db.backends.postgresql` and psycopg 3. Copy the exact host
and user from the dashboard; pooler hosts vary by project and region.

| Connection | Host | Port | User | `DB_POOL_MODE` | Use |
| --- | --- | --- | --- | --- | --- |
| Direct | `db.<project-ref>.supabase.co` | `5432` | `postgres` | `direct` | Migrations, management commands, and persistent servers with IPv6 connectivity (or Supabase's IPv4 add-on). |
| Session pooler | Dashboard pooler host | `5432` | `postgres.<project-ref>` | `session` | IPv4 access and persistent Django servers; a backend connection stays assigned for the client session. |
| Transaction pooler | Dashboard pooler host | `6543` | `postgres.<project-ref>` | `transaction` | Short-lived or serverless clients; a backend connection is assigned per transaction. |

Use a direct connection for migrations where possible, or the session pooler
when IPv4 connectivity is required. Switch the environment back to the desired
runtime connection afterward.

For transaction pooling, set both `DB_PORT=6543` and
`DB_POOL_MODE=transaction`. The settings disable Django server-side cursors and
psycopg automatic prepared statements because they depend on session state.
Selecting a pool mode does not change the host, user, or port automatically.

`DB_SSLMODE=require` is the default and requires an encrypted connection.
For certificate and hostname verification, download the CA certificate from
Supabase's database settings and set `DB_SSLMODE=verify-full` and
`DB_SSLROOTCERT` to its filesystem path. `require` provides encryption without
requiring certificate and hostname verification.

`DB_CONN_MAX_AGE` controls Django's connection lifetime in seconds and defaults
to `0`. Connections that persist across requests receive Django's connection
health checks. Keep the default for ASGI or short-lived workers.

## API and documentation

| Endpoint | Behavior |
| --- | --- |
| `GET /api/v1/health/` | Public liveness check returning `{"status": "ok"}` with HTTP 200. |
| `GET /api/v1/schema/` | OpenAPI schema; append `?format=json` for JSON. |
| `GET /api/v1/docs/` | Swagger UI. |
| `GET /api/v1/redoc/` | ReDoc. |

DRF uses namespace versioning, with `v1` as the default and only supported
version. API views default to authenticated access; the health and documentation
views are public. The health endpoint checks that the application can serve requests;
database connectivity is verified separately by management commands and tests.
Swagger UI and ReDoc load their browser assets from their default public CDNs.

## Verification

Use a local or dedicated PostgreSQL server for automated tests. Django creates
and drops a separate `test_<DB_NAME>` database, so the test role needs `CREATEDB`.
Point the `DB_*` environment variables at that server and use `DB_POOL_MODE=direct`.
For a local server without TLS, explicitly set `DB_SSLMODE=disable`.
PostgreSQL is required in every environment.

```sh
uv run python manage.py check
uv run python manage.py makemigrations --check --dry-run
uv run python manage.py migrate --check
uv run python manage.py test
uv run python manage.py spectacular --api-version v1 --validate --fail-on-warn
```

The tests cover the health endpoint, versioning, schema and documentation,
custom-user persistence and password hashing, and custom-user admin access.

## Environment and deployment

`DJANGO_DEBUG` defaults to `false`. Set `DJANGO_ALLOWED_HOSTS` to a comma-separated
list of deployment hostnames, and set `DJANGO_CSRF_TRUSTED_ORIGINS` when the admin
requires additional trusted origins, including their URL schemes. The timezone
defaults to UTC and can be set with `DJANGO_TIME_ZONE`.

Keep secrets in the deployment environment. `.env` files are ignored by Git.
Settings fail when required values are missing; there is no SQLite fallback.

Serve the application using `config.wsgi:application` or
`config.asgi:application`, run migrations, and collect static files with
`uv run python manage.py collectstatic --noinput`. Configure HTTPS and review
the deployment checks for your hosting environment:

```sh
uv run python manage.py check --deploy
```
