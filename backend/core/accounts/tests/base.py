import re
from contextlib import redirect_stdout
from email import policy
from email.parser import Parser
from io import StringIO

from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from core.models import User

EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']


class ConsoleMailMixin:
    def setUp(self):
        super().setUp()
        self.console = self.enterContext(redirect_stdout(StringIO()))

    @property
    def emails(self):
        parser = Parser(policy=policy.default)
        separator = '\n' + '-' * 79 + '\n'
        return [parser.parsestr(message) for message in self.console.getvalue().split(separator) if message.strip()]

    def emailed_otp(self):
        return re.search(r'\b[0-9]{6}\b', self.emails[-1].get_content()).group()


@override_settings(EMAIL_BACKEND=EMAIL_BACKEND, PASSWORD_HASHERS=PASSWORD_HASHERS)
class AuthAPITestCase(ConsoleMailMixin, APITestCase):
    email = 'student@example.com'
    password = 'Testing-Nimbus-Stone-958'
    new_password = 'Testing-Forest-Brush-621'

    def setUp(self):
        super().setUp()
        cache.clear()
        self.addCleanup(cache.clear)

    def student(self, email=None, **fields):
        return User.objects.create_user(
            email or self.email, **{'password': self.password, 'is_email_verified': True, **fields},
        )

    def post_auth(self, endpoint, data, **headers):
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.post(reverse(f'v1:{endpoint}'), data, format='json', **headers)

    def login(self, email=None, password=None):
        return self.post_auth('login', {'email': email or self.email, 'password': password or self.password})

    def assert_error(self, response, status_code, field=None):
        self.assertEqual(response.status_code, status_code, response.content)
        data = response.json()
        self.assertEqual(set(data), {'success', 'message', 'errors'})
        self.assertIs(data['success'], False)
        if field:
            self.assertIn(field, data['errors'])

    def assert_success(self, response, status_code=200):
        self.assertEqual(response.status_code, status_code, response.content)
        data = response.json()
        self.assertEqual(set(data), {'success', 'message', 'data'})
        self.assertIs(data['success'], True)
        return data['data']
