import os
from io import StringIO
from pathlib import Path
from runpy import run_path
from unittest.mock import patch

import environ
from django.core.exceptions import ImproperlyConfigured
from django.core.mail import get_connection
from django.core.mail.backends.smtp import EmailBackend as SMTPBackend
from django.test import SimpleTestCase, override_settings

REQUIRED_ENV = {
    'DJANGO_SECRET_KEY': 'test-only-django-key',
    'JWT_SIGNING_KEY': 'test-only-jwt-signing-key-with-32-bytes',
    'DB_NAME': 'killit_test',
    'DB_USER': 'test_user',
    'DB_PASSWORD': 'test-only-db-password',
    'DB_HOST': '127.0.0.1',
}
CONSOLE_BACKEND = 'django.core.mail.backends.console.EmailBackend'
SMTP_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'


class EnvironmentConfigurationTests(SimpleTestCase):
    def load_settings(self, environment=REQUIRED_ENV, *, dotenv=''):
        read_env = environ.Env.read_env

        def read_test_env(_path, **options):
            read_env(StringIO(dotenv), **options)

        with patch.dict(os.environ, environment, clear=True):
            with patch.object(environ.Env, 'read_env', side_effect=read_test_env):
                return run_path(str(Path(__file__).with_name('settings.py')))

    def test_required_startup_variables_reject_missing_and_blank_values(self):
        for name in REQUIRED_ENV:
            missing = {key: value for key, value in REQUIRED_ENV.items() if key != name}
            for environment in (missing, {**missing, name: '  '}):
                with self.subTest(name=name, missing=name not in environment):
                    with self.assertRaisesMessage(ImproperlyConfigured, f'{name} must be set and must not be blank.'):
                        self.load_settings(environment)

    def test_invalid_database_configuration_is_rejected_at_startup(self):
        for name, value in (
            ('DB_POOL_MODE', 'sqlite'),
            ('DB_SSLMODE', 'verify_ful'),
            ('DB_PORT', 'not-a-port'),
            ('DB_PORT', '65536'),
            ('DB_PORT', '0'),
            ('DB_CONN_MAX_AGE', '-1'),
        ):
            with self.subTest(name=name, value=value):
                with self.assertRaisesRegex(ImproperlyConfigured, f'^{name} must '):
                    self.load_settings({**REQUIRED_ENV, name: value})

    def test_connection_modes_use_postgresql_with_the_supplied_connection_fields(self):
        for mode, host, user, port, sslmode in (
            ('direct', '127.0.0.1', 'local_user', '5432', 'disable'),
            ('direct', 'db.project.example.test', 'postgres', '5432', 'verify-full'),
            ('session', 'pooler.example.test', 'postgres.project', '5432', 'verify-full'),
            ('transaction', 'pooler.example.test', 'postgres.project', '6543', 'verify-full'),
        ):
            with self.subTest(mode=mode, host=host):
                environment = {
                    **REQUIRED_ENV,
                    'DB_HOST': host, 'DB_USER': user, 'DB_PORT': port, 'DB_POOL_MODE': mode,
                    'DB_SSLMODE': sslmode, 'DB_CONN_MAX_AGE': '30',
                }
                if sslmode == 'verify-full':
                    environment['DB_SSLROOTCERT'] = 'test-provider-ca.crt'
                database = self.load_settings(environment)['DATABASES']['default']
                self.assertEqual(database['ENGINE'], 'django.db.backends.postgresql')
                self.assertEqual(database['HOST'], host)
                self.assertEqual(database['USER'], user)
                self.assertEqual(database['PORT'], int(port))
                self.assertEqual(database['CONN_MAX_AGE'], 30)
                self.assertIs(database['DISABLE_SERVER_SIDE_CURSORS'], mode == 'transaction')
                options = {'sslmode': sslmode}
                if sslmode == 'verify-full':
                    options['sslrootcert'] = 'test-provider-ca.crt'
                if mode == 'transaction':
                    options['prepare_threshold'] = None
                self.assertEqual(database['OPTIONS'], options)

    def test_dotenv_supplies_unset_values_but_does_not_override_process_environment(self):
        dotenv = 'DB_HOST=dotenv.example.test\nDB_PORT=6543\nDB_PASSWORD=test-dotenv-password\n'
        loaded = self.load_settings(dotenv=dotenv)
        database = loaded['DATABASES']['default']
        self.assertEqual(database['HOST'], REQUIRED_ENV['DB_HOST'])
        self.assertEqual(database['PASSWORD'], REQUIRED_ENV['DB_PASSWORD'])
        self.assertEqual(database['PORT'], 6543)
        with self.assertRaisesMessage(ImproperlyConfigured, 'DB_PASSWORD must be set and must not be blank.'):
            self.load_settings({**REQUIRED_ENV, 'DB_PASSWORD': ''}, dotenv=dotenv)

    def test_literal_credentials_survive_process_environment_and_dotenv_loading(self):
        credentials = {
            'DJANGO_SECRET_KEY': '$test-django#key',
            'JWT_SIGNING_KEY': '$test-jwt#signing-key-with-at-least-32-bytes',
            'DB_PASSWORD': '$test-pg#password',
            'EMAIL_HOST_USER': '$test-smtp-user',
            'EMAIL_HOST_PASSWORD': '$test-smtp#password',
        }
        dotenv = '\n'.join(f"{name}='{value}'" for name, value in credentials.items())
        for use_dotenv in (False, True):
            with self.subTest(use_dotenv=use_dotenv):
                if use_dotenv:
                    loaded = self.load_settings(
                        {key: value for key, value in REQUIRED_ENV.items() if key not in credentials}, dotenv=dotenv,
                    )
                else:
                    loaded = self.load_settings({**REQUIRED_ENV, **credentials})
                self.assertEqual(loaded['SECRET_KEY'], credentials['DJANGO_SECRET_KEY'])
                self.assertEqual(loaded['SIMPLE_JWT']['SIGNING_KEY'], credentials['JWT_SIGNING_KEY'])
                self.assertEqual(loaded['DATABASES']['default']['PASSWORD'], credentials['DB_PASSWORD'])
                self.assertEqual(loaded['EMAIL_HOST_USER'], credentials['EMAIL_HOST_USER'])
                self.assertEqual(loaded['EMAIL_HOST_PASSWORD'], credentials['EMAIL_HOST_PASSWORD'])

    def test_jwt_signing_key_must_be_long_enough_and_independent(self):
        for django_key, jwt_key in (
            (REQUIRED_ENV['DJANGO_SECRET_KEY'], 'too-short'),
            (REQUIRED_ENV['JWT_SIGNING_KEY'], REQUIRED_ENV['JWT_SIGNING_KEY']),
        ):
            with self.subTest(independent=django_key != jwt_key):
                with self.assertRaisesMessage(ImproperlyConfigured, 'JWT_SIGNING_KEY must be independent'):
                    self.load_settings({**REQUIRED_ENV, 'DJANGO_SECRET_KEY': django_key, 'JWT_SIGNING_KEY': jwt_key})

    def test_google_and_smtp_credentials_can_be_omitted_at_startup(self):
        loaded = self.load_settings()
        self.assertFalse(loaded['DEBUG'])
        self.assertEqual(loaded['GOOGLE_OAUTH_CLIENT_IDS'], ())
        self.assertEqual(loaded['DB_SSLMODE'], 'require')
        self.assertEqual(loaded['EMAIL_BACKEND'], SMTP_BACKEND)
        self.assertEqual(loaded['EMAIL_HOST'], 'localhost')
        self.assertEqual(loaded['EMAIL_PORT'], 587)
        self.assertEqual(loaded['EMAIL_HOST_USER'], '')
        self.assertEqual(loaded['EMAIL_HOST_PASSWORD'], '')
        self.assertTrue(loaded['EMAIL_USE_TLS'])
        self.assertFalse(loaded['EMAIL_USE_SSL'])

    def test_google_client_ids_are_read_as_a_comma_separated_allowlist(self):
        loaded = self.load_settings({
            **REQUIRED_ENV,
            'GOOGLE_OAUTH_CLIENT_IDS': ' web-test.apps.googleusercontent.com, ,mobile-test.apps.googleusercontent.com ',
        })
        self.assertEqual(loaded['GOOGLE_OAUTH_CLIENT_IDS'], (
            'web-test.apps.googleusercontent.com', 'mobile-test.apps.googleusercontent.com',
        ))

    def test_console_email_requires_debug_mode(self):
        environment = {**REQUIRED_ENV, 'EMAIL_BACKEND': CONSOLE_BACKEND}
        with self.assertRaisesMessage(ImproperlyConfigured, 'console email backend requires DJANGO_DEBUG=true'):
            self.load_settings(environment)
        loaded = self.load_settings({**environment, 'DJANGO_DEBUG': 'true'})
        self.assertEqual(loaded['EMAIL_BACKEND'], CONSOLE_BACKEND)

    def test_smtp_environment_configures_django_backend_without_sending_email(self):
        for port, use_ssl in ((587, False), (465, True)):
            with self.subTest(port=port):
                loaded = self.load_settings({
                    **REQUIRED_ENV,
                    'EMAIL_BACKEND': SMTP_BACKEND,
                    'EMAIL_HOST': 'smtp.example.test',
                    'EMAIL_PORT': str(port),
                    'EMAIL_HOST_USER': 'test-smtp-user',
                    'EMAIL_HOST_PASSWORD': 'test-only-smtp-password',
                    'EMAIL_USE_SSL': str(use_ssl),
                    'EMAIL_TIMEOUT': '12',
                    'DEFAULT_FROM_EMAIL': 'accounts@example.test',
                })
                with override_settings(**{key: value for key, value in loaded.items() if key.startswith('EMAIL_')}):
                    backend = get_connection()
                self.assertIsInstance(backend, SMTPBackend)
                self.assertEqual(backend.host, 'smtp.example.test')
                self.assertEqual(backend.port, port)
                self.assertEqual(backend.username, 'test-smtp-user')
                self.assertEqual(backend.password, 'test-only-smtp-password')
                self.assertEqual(backend.timeout, 12)
                self.assertIs(backend.use_ssl, use_ssl)
                self.assertIs(backend.use_tls, not use_ssl)
                self.assertEqual(loaded['DEFAULT_FROM_EMAIL'], 'accounts@example.test')
                self.assertIsNone(backend.connection)

    def test_invalid_smtp_configuration_is_rejected_at_startup(self):
        for variables, message in (
            ({'EMAIL_HOST_USER': 'test-user'}, 'Set both EMAIL_HOST_USER and EMAIL_HOST_PASSWORD'),
            ({'EMAIL_HOST_PASSWORD': 'test-only-password'}, 'Set both EMAIL_HOST_USER and EMAIL_HOST_PASSWORD'),
            ({'EMAIL_USE_TLS': 'true', 'EMAIL_USE_SSL': 'true'}, 'are mutually exclusive'),
            ({'EMAIL_USE_TLS': 'treu'}, 'EMAIL_USE_TLS must be true or false'),
            ({'EMAIL_PORT': '-1'}, 'EMAIL_PORT must be between 1 and 65535'),
            ({'EMAIL_TIMEOUT': '0'}, 'EMAIL_TIMEOUT must be at least 1'),
        ):
            with self.subTest(variables=tuple(variables)):
                with self.assertRaisesMessage(ImproperlyConfigured, message):
                    self.load_settings({**REQUIRED_ENV, **variables})
