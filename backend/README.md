# Killit backend

Django 5.2 LTS, Django REST Framework, Simple JWT, drf-spectacular, and PostgreSQL
through psycopg 3. Supabase hosts PostgreSQL only; Django owns users and
authentication. Settings live in `config/settings.py`, the account and OTP
models in `core/models.py`, and the student auth API and its tests in
`core/accounts/`.

## Setup

Install Python 3.12 or newer and [uv](https://docs.astral.sh/uv/getting-started/installation/).
Use a local PostgreSQL database and role, or get the PostgreSQL connection
fields from the Supabase dashboard's **Connect** dialog. No Supabase, Google,
or SMTP credentials are needed to develop with local PostgreSQL and console email.

From the repository root:

```sh
cd backend
uv sync --locked
cp .env.example .env
```

On PowerShell, use `Copy-Item .env.example .env` for the copy step.

Run this command twice to generate two independent secrets:

```sh
uv run python -c "import secrets; print(secrets.token_urlsafe(64))"
```

Set `DJANGO_SECRET_KEY` and `JWT_SIGNING_KEY` in `.env`, then fill in `DB_NAME`,
`DB_USER`, `DB_PASSWORD`, and `DB_HOST`. Both secrets and all four database fields
are required. Django reads `backend/.env` when present, but environment variables
supplied to the process take precedence, even when explicitly empty. Secrets
are read literally: for example, a leading `$` does not expand to another
variable. For local PostgreSQL use `DB_HOST=127.0.0.1`, its local port, and
`DB_POOL_MODE=direct`. Set `DB_SSLMODE=disable` only if the local instance does
not use TLS.

The example uses `DJANGO_DEBUG=true` and the console email backend. Registration,
verification resends, and password resets print emails and OTPs to the terminal
instead of sending them. Keep `GOOGLE_OAUTH_CLIENT_IDS` empty unless testing with
configured Google clients.

```sh
uv run python manage.py check
uv run python manage.py migrate
uv run python manage.py runserver
```

### Upgrading the original scaffold

`core.User` remains the configured user model. The original `0001_initial`
migration is unchanged. `0002_prepare_account_data` normalizes existing emails
and preserves Super Admin privileges. `0003_account_authentication` converts
legacy numeric IDs and their foreign keys to UUIDs, removes usernames, and
creates the account constraints and OTP table. The Simple JWT blacklist
migrations run after the UUID conversion.

For a populated database, back up PostgreSQL and stop application writes before
running `migrate`. Give every legacy account a valid email, resolve emails that
would become duplicates after normalization, and reconcile accounts whose staff
and superuser flags disagree. The migration stops rather than guessing how to
fix those rows. The upgrade is irreversible; rollback requires restoring the
backup. Existing passwords are preserved, but legacy students must request a
verification code and verify their email before using the API.

### Provisioning the initial Super Admin

From a trusted terminal with the target database configured, run
`uv run python manage.py createsuperuser` after migrations. Enter the intended
operator's email and a unique strong password at the prompts; do not put the
password on the command line or in source control. The command sets
`role=administrator` with both `is_staff` and `is_superuser` enabled. Ordinary
Administrators have neither flag. No public endpoint can grant these privileges.
Neither account type can use student JWT authentication. This release exposes
no administrative interface or session-login workflow.

## Supabase PostgreSQL connections

Local and Supabase connections use `django.db.backends.postgresql` and psycopg 3.
There is no SQLite fallback. Map the database name, user, raw password, host,
and port from the Supabase connection string to `DB_NAME`, `DB_USER`,
`DB_PASSWORD`, `DB_HOST`, and `DB_PORT`. Do not put a whole URI in `DB_HOST` or
paste a URL-encoded password into `DB_PASSWORD`. `DATABASE_URL` is not read.
Copy the exact Supabase pooler host and user; they vary by project and region.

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

`manage.py check` validates the Django configuration but does not prove a
database connection works. Use `manage.py migrate` to connect to PostgreSQL and
apply migrations. Missing required fields or invalid ports, pool modes, or SSL
modes raise configuration errors; bad credentials or an unreachable host fail
when connecting. Neither case falls back to another database.

## Student authentication API

All paths in this table are relative to `/api/v1/auth/`. Send JSON; unknown
fields are rejected. Only `me/` and `password/change/` require an access token
in `Authorization: Bearer <access>`.

| Method and path | Request fields | Result |
| --- | --- | --- |
| `POST register/` | `email`, `password`, `password_confirmation`; optional `first_name`, `last_name` | `201`; send verification OTP and return `verification_required`. No tokens. |
| `POST verify-email/` | `email`, `otp` | Verify email. No tokens. |
| `POST resend-verification/` | `email` | Replace the verification OTP if eligible. |
| `POST login/` | `email`, `password` | Return `access` and `refresh` for a verified, active student. |
| `POST google/` | `id_token` | Return `access` and `refresh` for a verified Google student identity. |
| `POST token/refresh/` | `refresh` | Rotate the refresh token and return a new `access` and `refresh`. |
| `POST logout/` | `refresh` | Blacklist the supplied refresh token. An access token is not needed. |
| `POST password-reset/request/` | `email` | Return the same acknowledgment whether or not an email is sent. |
| `POST password-reset/confirm/` | `email`, `otp`, `new_password`, `password_confirmation` | Set a new password and revoke the account's refresh tokens. |
| `POST password/change/` | `current_password`, `new_password`, `password_confirmation` | Change the signed-in student's password and revoke their refresh tokens. |
| `GET me/` | None | Return the signed-in student's profile. |
| `PATCH me/` | `first_name` and/or `last_name` | Update names only and return the profile. |

Success responses contain `success: true`, `message`, and `data` (an empty
object when there is no payload). Errors contain `success: false`, `message`,
and `errors` (a map of fields to message lists when applicable). Duplicate
registration and Google account conflicts return `409`. Rate limits return
`429` with `Retry-After` in seconds.

### Email and password flows

Register, submit the emailed code, then log in. Emails are trimmed and
lowercased. OTPs are six-digit **strings** (leading zeros matter), expire in
ten minutes, and allow five attempts. A replacement can be sent after 60
seconds. It invalidates the previous code. Verification and reset codes are
stored as separate keyed hashes and are single-use. PostgreSQL row locks enforce
these rules even when requests race.

Only verified, active students with a password can reset it. Google-only
accounts must sign in through Google. A reset request returns the same `200`
and message for missing accounts, ineligible accounts, and resend cooldowns.
Delivery waits until after the response body so clients do not wait on SMTP.
Emails are sent only after the database commit; if delivery fails, retry the
request after the cooldown.

### Google sign-in

Configure the client applications in Google Cloud and set `GOOGLE_OAUTH_CLIENT_IDS`
to the comma-separated client IDs that can be audiences for Killit ID tokens.
An empty or unset list does not affect startup; `POST /api/v1/auth/google/`
returns `503` (`Google sign-in is currently unavailable.`) without contacting
Google. The client sends the Google **ID token**, not a Google access token,
authorization code, or profile object. The backend checks the signature, issuer,
audience against the configured IDs, expiry, subject, and verified email. This
flow does not need a Google client secret and has no validation bypass.

A new verified Google email creates a verified student bound to its Google
subject. An existing email is not automatically linked, and sign-in does not
change the account email. Use the original login method if the endpoint returns
`409`. Account linking and administrative Google sign-in are not implemented.

### JWT lifecycle

Access tokens last 15 minutes and refresh tokens last seven days. On refresh,
replace both stored tokens; the old refresh token is blacklisted. Logout revokes
the submitted refresh token. Password reset and change revoke all unexpired
refresh tokens for the student. Already-issued access tokens can remain usable
until they expire. Every protected request and refresh checks current account
state and role in the database. Tokens contain no email, names, or roles.

## Health and OpenAPI

| Endpoint | Behavior |
| --- | --- |
| `GET /api/v1/health/` | Public liveness check returning `{"status": "ok"}` with HTTP 200. |
| `GET /api/v1/schema/` | OpenAPI schema; append `?format=json` for JSON. |
| `GET /api/v1/docs/` | Swagger UI. |
| `GET /api/v1/redoc/` | ReDoc. |

The health and documentation endpoints are public. The health endpoint does
not check database connectivity. Swagger UI and ReDoc load browser assets from
their default public CDNs.

## Verification

Use a local or dedicated PostgreSQL server for automated tests. Django creates
and drops a separate `test_<DB_NAME>` database, so the test role needs `CREATEDB`.
Point the `DB_*` environment variables at that server and use `DB_POOL_MODE=direct`.
For a local server without TLS, explicitly set `DB_SSLMODE=disable`. PostgreSQL
is required in every environment. Automated email tests use Django's console
backend and capture its output, so OTPs stay out of test logs. Google tests mock
the certificate transport and verify signed test tokens without contacting Google.
Configuration tests load SMTP settings without opening an SMTP connection.

```sh
uv run python manage.py check
uv run python manage.py makemigrations --check --dry-run
uv run python manage.py migrate --check
uv run python manage.py test
uv run python manage.py spectacular --api-version v1 --validate --fail-on-warn
```

Tests cover the existing health and documentation endpoints, account constraints,
registration and OTP limits, JWT rotation and revocation, Google validation,
password management, profile permissions, and concurrent requests on PostgreSQL.

## Environment and deployment

Use `.env.example` as a local template, not a production configuration. Keep
secrets out of Git. To deploy, inject the following variables and set
`DJANGO_DEBUG=false`.

| Requirement | Variables | Expected configuration |
| --- | --- | --- |
| Required at startup | `DJANGO_SECRET_KEY`, `JWT_SIGNING_KEY` | Separate generated secrets; the JWT key must be at least 32 bytes. |
| Required at startup | `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` | Nonblank fields for the selected PostgreSQL database. |
| Required for deployed requests | `DJANGO_ALLOWED_HOSTS` | Comma-separated hostnames Django should accept. |
| Optional Django settings | `DJANGO_DEBUG`, `DJANGO_TIME_ZONE`, `DJANGO_CSRF_TRUSTED_ORIGINS`, `AUTH_NUM_PROXIES` | Defaults: `false`, `UTC`, empty, and `0`, respectively. |
| Optional PostgreSQL settings | `DB_PORT`, `DB_POOL_MODE`, `DB_CONN_MAX_AGE`, `DB_SSLMODE`, `DB_SSLROOTCERT` | Defaults: `5432`, `direct`, `0`, `require`, and no custom CA file. Set the port for a pooler and the CA file for `verify-full` when needed. |
| Enables Google sign-in | `GOOGLE_OAUTH_CLIENT_IDS` | Comma-separated OAuth client IDs. Empty or unset disables Google sign-in. |
| Enables delivery through a real SMTP relay | `EMAIL_BACKEND`, `EMAIL_HOST`, `DEFAULT_FROM_EMAIL` | Select the SMTP backend and set the provider's host and an authorized sender. SMTP is the default backend. |
| Required for SMTP providers that authenticate | `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` | Set both, or leave both unset for an unauthenticated relay. One without the other is a configuration error in SMTP mode. |
| Optional SMTP settings | `EMAIL_PORT`, `EMAIL_USE_TLS`, `EMAIL_USE_SSL`, `EMAIL_TIMEOUT` | Defaults to port `587`, STARTTLS on, implicit SSL off, and a five-second timeout. Use the provider's port and transport settings. |
| Development-only values | `DJANGO_DEBUG=true`, `EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend` | Explicitly enable console mail for local OTP testing. Production must not print OTPs. |

### Activating SMTP

Set `EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend` (or leave it
unset), `EMAIL_HOST` to the provider's relay, and `DEFAULT_FROM_EMAIL` to its
verified sender. For STARTTLS, set `EMAIL_USE_TLS=true` and `EMAIL_USE_SSL=false`
(usually port `587`). For implicit TLS, set `EMAIL_USE_SSL=true` and
`EMAIL_USE_TLS=false` (usually port `465`). Use the provider's actual port. If
`EMAIL_USE_TLS` is unset, it defaults to the opposite of `EMAIL_USE_SSL`.

With both SMTP credentials unset, Django does not authenticate. If you leave
the SMTP settings unset, Django attempts `localhost:587` on email actions;
startup does not contact the relay. If no relay is available, the backend logs
a delivery warning while the API keeps its normal acknowledgment. It does not
fall back to console delivery. Selecting console mail when `DJANGO_DEBUG=false`
is a startup error.

### Production rollout

Supply the provider configuration through the deployment environment and run
migrations using the direct or session PostgreSQL connection. Use encrypted
PostgreSQL connections for Supabase; prefer `verify-full` with the appropriate
CA for hostname verification. Only activate Google sign-in and SMTP once their
client IDs or relay settings are available. No source changes are needed to
supply these values.

Auth endpoint rate limits use DRF's per-process cache. Apply shared ingress
limits when running multiple workers or instances. `AUTH_NUM_PROXIES=0` uses
the direct peer address; set the exact trusted proxy count only if those proxies
control `X-Forwarded-For` and direct ingress is blocked. OTP attempt limits and
cooldowns remain enforced in PostgreSQL across workers. Do not log auth request
bodies, authorization headers, or auth response bodies. Use
`uv run python manage.py flushexpiredtokens` to prune expired blacklist records.

Serve the application using `config.wsgi:application` or
`config.asgi:application`, run migrations, and collect static files with
`uv run python manage.py collectstatic --noinput`. Configure HTTPS and review
the deployment checks for your hosting environment:

```sh
uv run python manage.py check --deploy
```
