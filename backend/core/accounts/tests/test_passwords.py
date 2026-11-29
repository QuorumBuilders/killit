from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken

from core.models import EmailOTP, User

from .base import AuthAPITestCase


class PasswordResetTests(AuthAPITestCase):
    def request_reset(self, email=None):
        return self.post_auth('password-reset-request', {'email': email or self.email})

    def confirm(self, otp, **fields):
        return self.post_auth('password-reset-confirm', {
            'email': self.email, 'otp': otp, 'new_password': self.new_password,
            'password_confirmation': self.new_password, **fields,
        })

    def test_request_does_not_reveal_account_existence_or_eligibility(self):
        self.student()
        self.student('inactive@example.com', is_active=False)
        self.student('pending@example.com', is_email_verified=False)
        self.student('google@example.com', password=None, google_subject='google-user')
        self.student('admin@example.com', role=User.Role.ADMINISTRATOR)
        known = self.request_reset(self.email.upper())
        self.assert_success(known)

        for email in (self.email, 'missing', 'inactive', 'pending', 'google', 'admin'):
            address = email if '@' in email else f'{email}@example.com'
            with self.subTest(address=address):
                response = self.request_reset(address)
                self.assertEqual(response.status_code, known.status_code)
                self.assertEqual(response.json(), known.json())
        self.assertEqual(len(self.emails), 1)
        self.assertEqual(str(self.emails[0]['To']), self.email)
        self.assertEqual(EmailOTP.objects.get().purpose, EmailOTP.Purpose.PASSWORD_RESET)

    def test_request_masks_email_delivery_errors(self):
        self.student()
        with patch('core.accounts.mail.send_mail', side_effect=OSError('private SMTP configuration')):
            with self.assertLogs('core.accounts.mail', 'WARNING') as logs:
                known = self.request_reset()
        unknown = self.request_reset('missing@example.com')
        self.assert_success(known)
        self.assertEqual(known.json(), unknown.json())
        self.assertNotIn('private SMTP configuration', '\n'.join(logs.output))

    def test_valid_reset_consumes_otp_changes_password_and_revokes_all_refresh_tokens(self):
        user = self.student()
        sessions = [self.assert_success(self.login()) for _session in range(2)]
        self.request_reset()
        otp = self.emailed_otp()
        self.assert_success(self.confirm(otp))
        self.assert_error(self.confirm(otp), 400, 'otp')
        self.assertIsNotNone(EmailOTP.objects.get().consumed_at)
        user.refresh_from_db()
        self.assertTrue(user.check_password(self.new_password))
        self.assert_error(self.login(), 401)
        self.assert_success(self.login(password=self.new_password))
        for tokens in sessions:
            self.assert_error(self.post_auth('token-refresh', {'refresh': tokens['refresh']}), 401)
        self.assertEqual(BlacklistedToken.objects.filter(token__user=user).count(), 2)

    def test_wrong_reset_code_cannot_change_password_and_stops_working_after_five_attempts(self):
        user = self.student()
        self.request_reset()
        otp = self.emailed_otp()
        wrong = '123456' if otp != '123456' else '654321'
        for _attempt in range(5):
            self.assert_error(self.confirm(wrong), 400, 'otp')
        self.assert_error(self.confirm(otp), 400, 'otp')
        self.assertEqual(EmailOTP.objects.get().failed_attempts, 5)
        user.refresh_from_db()
        self.assertTrue(user.check_password(self.password))

    def test_expired_reset_code_does_not_change_password(self):
        user = self.student()
        self.request_reset()
        EmailOTP.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assert_error(self.confirm(self.emailed_otp()), 400, 'otp')
        user.refresh_from_db()
        self.assertTrue(user.check_password(self.password))

    def test_invalid_password_does_not_consume_a_valid_otp(self):
        user = self.student()
        self.request_reset()
        otp = self.emailed_otp()
        self.assert_error(self.confirm(otp, password_confirmation='does-not-match'), 400, 'password_confirmation')
        self.assert_error(self.confirm(otp, new_password='1234', password_confirmation='1234'), 400, 'new_password')
        self.assertIsNone(EmailOTP.objects.get().consumed_at)
        user.refresh_from_db()
        self.assertTrue(user.check_password(self.password))
        self.assert_success(self.confirm(otp))

    def test_reset_rolls_back_both_password_and_otp_if_token_revocation_fails(self):
        user = self.student()
        tokens = self.assert_success(self.login())
        self.request_reset()
        otp = self.emailed_otp()
        with patch('core.accounts.services.revoke_refresh_tokens', side_effect=RuntimeError('private detail')):
            with self.assertLogs('core.accounts.errors', 'ERROR') as logs:
                response = self.confirm(otp)
        self.assert_error(response, 500)
        self.assertNotContains(response, 'private detail', status_code=500)
        self.assertNotIn('private detail', '\n'.join(logs.output))
        user.refresh_from_db()
        self.assertTrue(user.check_password(self.password))
        self.assertIsNone(EmailOTP.objects.get().consumed_at)
        self.assert_success(self.post_auth('token-refresh', {'refresh': tokens['refresh']}))

    def test_request_and_confirm_have_ip_limits_for_unknown_accounts(self):
        for send, limit in ((self.request_reset, 10), (lambda: self.confirm('000000'), 30)):
            for _attempt in range(limit):
                self.assertNotEqual(send().status_code, 429)
            self.assert_error(send(), 429)
        self.assertEqual(self.emails, [])


class PasswordChangeTests(AuthAPITestCase):
    def change(self, **fields):
        return self.post_auth('password-change', {
            'current_password': self.password, 'new_password': self.new_password,
            'password_confirmation': self.new_password, **fields,
        })

    def test_change_requires_bearer_and_validates_current_password_new_password_and_confirmation(self):
        user = self.student()
        self.assert_error(self.change(), 401)
        tokens = self.assert_success(self.login())
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
        self.assert_error(self.change(current_password='wrong-password'), 400, 'current_password')
        self.assert_error(self.change(new_password='1234', password_confirmation='1234'), 400, 'new_password')
        self.assert_error(self.change(password_confirmation='does-not-match'), 400, 'password_confirmation')
        user.refresh_from_db()
        self.assertTrue(user.check_password(self.password))
        self.assertFalse(BlacklistedToken.objects.exists())

    def test_change_only_affects_current_user_and_revokes_all_of_their_refresh_tokens(self):
        user = self.student()
        other = self.student('other@example.com')
        other_tokens = self.assert_success(self.login(other.email))
        sessions = [self.assert_success(self.login()) for _session in range(2)]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {sessions[0]['access']}")
        self.assert_error(self.change(user_id=str(other.pk)), 400, 'user_id')
        self.assert_success(self.post_auth('password-reset-request', {'email': self.email}))
        self.assert_success(self.change())
        user.refresh_from_db()
        other.refresh_from_db()
        self.assertTrue(user.check_password(self.new_password))
        self.assertTrue(other.check_password(self.password))
        self.assertFalse(EmailOTP.objects.filter(user=user).exists())
        for tokens in sessions:
            self.assert_error(self.post_auth('token-refresh', {'refresh': tokens['refresh']}), 401)
        self.assert_success(self.post_auth('token-refresh', {'refresh': other_tokens['refresh']}))
        self.assertEqual(BlacklistedToken.objects.filter(token__user=user).count(), 2)
