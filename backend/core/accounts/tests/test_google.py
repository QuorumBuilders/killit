import json
from time import time
from types import SimpleNamespace
from unittest.mock import patch

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from django.test import override_settings
from django.urls import reverse
from google.auth import crypt, jwt
from google.auth.exceptions import TransportError
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

from core.models import User

from .base import AuthAPITestCase

WEB_CLIENT_ID = 'example-web.apps.googleusercontent.com'
NATIVE_CLIENT_ID = 'example-native.apps.googleusercontent.com'


@override_settings(GOOGLE_OAUTH_CLIENT_IDS=(WEB_CLIENT_ID, NATIVE_CLIENT_ID))
class GoogleAuthTests(AuthAPITestCase):
    key_id = 'test-key'
    subject = 'test-google-subject'

    @classmethod
    def make_signer(cls, key):
        return crypt.RSASigner.from_string(key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption(),
        ), key_id=cls.key_id)

    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        cls.signer = cls.make_signer(key)
        cls.wrong_signer = cls.make_signer(rsa.generate_private_key(public_exponent=65537, key_size=2048))
        cls.public_key = key.public_key().public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo,
        ).decode()

    def setUp(self):
        super().setUp()
        self.transport = self.enterContext(patch('core.accounts.google.google_requests.Request'))
        self.transport.return_value.return_value = SimpleNamespace(
            status=200, data=json.dumps({self.key_id: self.public_key}).encode(),
        )

    def google_login(self, *, signer=None, **claims):
        now = int(time())
        token = jwt.encode(signer or self.signer, {
            'iss': 'https://accounts.google.com', 'aud': WEB_CLIENT_ID, 'sub': self.subject,
            'email': self.email.upper(), 'email_verified': True, 'iat': now - 10, 'exp': now + 300,
            **claims,
        }).decode()
        return self.post_auth('google', {'id_token': token})

    def test_verified_google_identity_creates_a_student_and_can_sign_in_again(self):
        tokens = self.assert_success(self.google_login(aud=NATIVE_CLIENT_ID))
        user = User.objects.get(email=self.email)
        self.assertEqual(user.google_subject, self.subject)
        self.assertEqual(user.role, User.Role.STUDENT)
        self.assertTrue(user.can_use_student_api)
        self.assertFalse(user.has_usable_password())
        self.assertIsNotNone(user.last_login)
        profile = self.client.get(reverse('v1:me'), HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        self.assertEqual(self.assert_success(profile)['id'], str(user.pk))
        self.assert_success(self.google_login())
        self.assertEqual(User.objects.count(), 1)

    def test_invalid_signature_expiry_audience_issuer_and_unverified_email_are_rejected(self):
        now = int(time())
        for claims in (
            {'signer': self.wrong_signer},
            {'iat': now - 500, 'exp': now - 60},
            {'aud': 'not-an-allowed-client.apps.googleusercontent.com'},
            {'iss': 'https://wrong-issuer.example.com'},
            {'email_verified': False},
            {'email_verified': 'true'},
            {'email': 'bad-email'},
            {'sub': ''},
        ):
            with self.subTest(claims=claims.keys()):
                self.assert_error(self.google_login(**claims), 401)
        self.assert_error(self.post_auth('google', {'id_token': 'not-a-jwt'}), 401)
        self.assertFalse(User.objects.exists())
        self.assertFalse(OutstandingToken.objects.exists())

    def test_existing_password_account_is_not_linked_or_mutated(self):
        user = self.student(is_email_verified=False)
        self.assert_error(self.google_login(), 409)
        user.refresh_from_db()
        self.assertIsNone(user.google_subject)
        self.assertFalse(user.is_email_verified)
        self.assertTrue(user.check_password(self.password))
        self.assertFalse(OutstandingToken.objects.exists())

    def test_linked_account_requires_both_original_subject_and_email(self):
        self.assert_success(self.google_login())
        self.assert_error(self.google_login(sub='another-subject'), 409)
        self.assert_error(self.google_login(email='another@example.com'), 409)
        self.assertEqual(User.objects.get().email, self.email)
        self.assertEqual(OutstandingToken.objects.count(), 1)

    def test_inactive_and_administrator_accounts_do_not_get_tokens(self):
        self.student(is_active=False, google_subject=self.subject)
        administrator = self.student('admin@example.com', role=User.Role.ADMINISTRATOR, google_subject='admin-subject')
        self.assert_error(self.google_login(), 401)
        self.assert_error(self.google_login(email=administrator.email, sub=administrator.google_subject), 401)
        self.assertFalse(OutstandingToken.objects.exists())

    @override_settings(GOOGLE_OAUTH_CLIENT_IDS=())
    def test_google_is_disabled_without_client_ids(self):
        self.assert_error(self.google_login(), 503)
        self.transport.assert_not_called()

    def test_google_transport_failure_does_not_leak_internal_errors(self):
        self.transport.return_value.side_effect = TransportError('private transport error')
        response = self.google_login()
        self.assert_error(response, 503)
        self.assertNotContains(response, 'private transport error', status_code=503)
        self.assertFalse(User.objects.exists())
