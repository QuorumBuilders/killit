from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import OutstandingToken

from core.models import EmailOTP, User

from .base import AuthAPITestCase


class RegistrationAndVerificationTests(AuthAPITestCase):
    def register(self, **overrides):
        return self.post_auth('register', {
            'email': self.email,
            'password': self.password,
            'password_confirmation': self.password,
            **overrides,
        })

    def verify(self, otp, email=None):
        return self.post_auth('verify-email', {'email': email or self.email, 'otp': otp})

    def test_registration_normalizes_email_and_sends_a_hashed_six_digit_code(self):
        with patch('core.accounts.otp.secrets.randbelow', return_value=35042):
            response = self.register(email='  STUDENT@Example.COM  ', first_name=' Ada ')
        self.assertEqual(self.assert_success(response, 201), {'verification_required': True})
        user = User.objects.get(email=self.email)
        self.assertEqual(user.first_name, 'Ada')
        self.assertEqual(user.last_name, '')
        self.assertTrue(user.check_password(self.password))
        self.assertEqual(user.role, User.Role.STUDENT)
        self.assertTrue(user.is_active)
        self.assertFalse(user.is_email_verified)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertFalse(OutstandingToken.objects.exists())
        self.assertEqual(len(self.emails), 1)
        self.assertEqual(str(self.emails[0]['To']), self.email)
        otp = self.emailed_otp()
        self.assertEqual(otp, '035042')
        challenge = EmailOTP.objects.get(user=user, purpose=EmailOTP.Purpose.VERIFICATION)
        self.assertNotEqual(challenge.code_hash, otp)
        self.assertEqual(len(challenge.code_hash), 64)
        self.assertEqual(challenge.expires_at - challenge.issued_at, timedelta(minutes=10))
        self.assertNotContains(response, otp, status_code=201)

    def test_duplicate_registration_does_not_replace_password_or_send_another_code(self):
        self.assert_success(self.register(), 201)
        duplicate = self.register(
            email='STUDENT@example.com', password=self.new_password, password_confirmation=self.new_password,
        )
        self.assert_error(duplicate, 409)
        self.assertEqual(User.objects.count(), 1)
        self.assertTrue(User.objects.get().check_password(self.password))
        self.assertEqual(len(self.emails), 1)

    def test_invalid_registration_returns_field_errors(self):
        for fields, error in (
            ({'email': 'bad-email'}, 'email'),
            ({'password': '1234', 'password_confirmation': '1234'}, 'password'),
            ({'password_confirmation': self.new_password}, 'password_confirmation'),
        ):
            with self.subTest(error=error):
                self.assert_error(self.register(**fields), 400, error)
        self.assertFalse(User.objects.exists())
        self.assertEqual(self.emails, [])

    def test_registration_rejects_all_client_supplied_privilege_fields(self):
        protected = {
            'role': 'administrator', 'is_staff': True, 'is_superuser': True,
            'is_email_verified': True, 'is_active': False, 'google_subject': 'arbitrary',
        }
        response = self.register(**protected)
        self.assert_error(response, 400)
        self.assertEqual(set(response.json()['errors']), set(protected))
        self.assertFalse(User.objects.exists())
        self.assertEqual(self.emails, [])

    def test_correct_code_verifies_account_only_once_and_does_not_issue_tokens(self):
        self.register()
        otp = self.emailed_otp()
        self.assert_error(self.login(), 403)
        self.assertEqual(self.assert_success(self.verify(otp, email=self.email.upper())), {})
        self.assertTrue(User.objects.get().is_email_verified)
        self.assertIsNotNone(EmailOTP.objects.get().consumed_at)
        self.assertFalse(OutstandingToken.objects.exists())
        self.assert_error(self.verify(otp), 400, 'otp')
        self.assert_success(self.post_auth('resend-verification', {'email': self.email}))
        self.assertEqual(len(self.emails), 1)
        self.assert_success(self.login())

    def test_wrong_codes_are_counted_and_lock_out_the_correct_code_after_five_attempts(self):
        self.register()
        otp = self.emailed_otp()
        wrong = '123456' if otp != '123456' else '654321'
        self.assert_error(self.verify(int(wrong)), 400, 'otp')
        self.assertEqual(EmailOTP.objects.get().failed_attempts, 0)

        for attempt in range(1, 6):
            self.assert_error(self.verify(wrong), 400, 'otp')
            self.assertEqual(EmailOTP.objects.get().failed_attempts, attempt)
        self.assert_error(self.verify(otp), 400, 'otp')
        self.assertFalse(User.objects.get().is_email_verified)
        self.assertIsNone(EmailOTP.objects.get().consumed_at)

    def test_expired_code_does_not_verify_the_account(self):
        self.register()
        EmailOTP.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assert_error(self.verify(self.emailed_otp()), 400, 'otp')
        self.assertFalse(User.objects.get().is_email_verified)

    def test_resend_enforces_cooldown_and_invalidates_the_previous_code(self):
        self.register()
        original = self.emailed_otp()
        self.assertEqual(len(self.emails), 1)
        cooldown = self.post_auth('resend-verification', {'email': self.email})
        self.assert_error(cooldown, 429)
        self.assertGreater(int(cooldown['Retry-After']), 0)
        self.assertEqual(len(self.emails), 1)

        EmailOTP.objects.update(issued_at=timezone.now() - timedelta(seconds=61))
        self.assert_success(self.post_auth('resend-verification', {'email': self.email}))
        self.assertEqual(len(self.emails), 2)
        new = self.emailed_otp()
        self.assertNotEqual(original, new)
        self.assertEqual(EmailOTP.objects.count(), 1)
        self.assert_error(self.verify(original), 400, 'otp')
        self.assert_success(self.verify(new))

    def test_verification_and_resend_have_ip_rate_limits_even_for_unknown_addresses(self):
        for endpoint, data, limit in (
            ('verify-email', {'email': self.email, 'otp': '000000'}, 30),
            ('resend-verification', {'email': self.email}, 10),
        ):
            with self.subTest(endpoint=endpoint):
                for _attempt in range(limit):
                    self.assertNotEqual(self.post_auth(endpoint, data).status_code, 429)
                response = self.post_auth(endpoint, data)
                self.assert_error(response, 429)
                self.assertGreater(int(response['Retry-After']), 0)
