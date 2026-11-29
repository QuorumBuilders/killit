from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from threading import Barrier

from django.core.cache import cache
from django.db import connections
from django.test import TransactionTestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient, APIRequestFactory
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from core.accounts.services import login_student, register_student
from core.accounts.views import PasswordResetRequestView
from core.models import EmailOTP, User

from .base import EMAIL_BACKEND, PASSWORD_HASHERS, ConsoleMailMixin


@override_settings(EMAIL_BACKEND=EMAIL_BACKEND, PASSWORD_HASHERS=PASSWORD_HASHERS)
class AuthConcurrencyTests(ConsoleMailMixin, TransactionTestCase):
    email = 'student@example.com'
    password = 'Testing-Signal-Bridge-163'
    new_password = 'Testing-Mango-Shore-429'

    def setUp(self):
        super().setUp()
        cache.clear()
        self.addCleanup(cache.clear)

    def parallel_posts(self, *requests):
        start = Barrier(len(requests))

        def post_request(details):
            endpoint, data = details
            try:
                start.wait(timeout=10)
                response = APIClient().post(reverse(f'v1:{endpoint}'), data, format='json')
                return response.status_code, response.json()
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=len(requests)) as executor:
            return list(executor.map(post_request, requests))

    def test_simultaneous_verification_requests_cannot_consume_one_otp_twice(self):
        register_student(self.email, self.password)
        request = ('verify-email', {'email': self.email, 'otp': self.emailed_otp()})
        responses = self.parallel_posts(request, request)
        self.assertCountEqual([status for status, _body in responses], [200, 400])
        self.assertTrue(User.objects.get().is_email_verified)
        self.assertIsNotNone(EmailOTP.objects.get().consumed_at)

    def test_simultaneous_resend_requests_can_only_issue_one_code(self):
        register_student(self.email, self.password)
        EmailOTP.objects.update(issued_at=timezone.now() - timedelta(seconds=61))
        request = ('resend-verification', {'email': self.email})
        responses = self.parallel_posts(request, request)
        self.assertCountEqual([status for status, _body in responses], [200, 429])
        self.assertEqual(len(self.emails), 2)
        self.assertEqual(EmailOTP.objects.count(), 1)

    def test_simultaneous_refresh_requests_cannot_both_rotate_the_same_token(self):
        User.objects.create_user(self.email, self.password, is_email_verified=True)
        tokens = login_student(self.email, self.password)
        request = ('token-refresh', {'refresh': tokens['refresh']})
        responses = self.parallel_posts(request, request)
        self.assertCountEqual([status for status, _body in responses], [200, 401])
        self.assertEqual(OutstandingToken.objects.count(), 2)
        self.assertEqual(BlacklistedToken.objects.count(), 1)

    def test_reset_revokes_refresh_tokens_even_if_a_request_rotates_first(self):
        User.objects.create_user(self.email, self.password, is_email_verified=True)
        tokens = login_student(self.email, self.password)
        APIClient().post(reverse('v1:password-reset-request'), {'email': self.email}, format='json')
        reset, refresh = self.parallel_posts(
            ('password-reset-confirm', {
                'email': self.email, 'otp': self.emailed_otp(),
                'new_password': self.new_password, 'password_confirmation': self.new_password,
            }),
            ('token-refresh', {'refresh': tokens['refresh']}),
        )
        self.assertEqual(reset[0], 200)
        self.assertIn(refresh[0], (200, 401))
        self.assertTrue(User.objects.get().check_password(self.new_password))
        self.assertEqual(OutstandingToken.objects.count(), BlacklistedToken.objects.count())

    def test_reset_email_waits_for_the_response_to_close(self):
        User.objects.create_user(self.email, self.password, is_email_verified=True)
        request = APIRequestFactory().post(
            reverse('v1:password-reset-request'), {'email': self.email}, format='json',
        )
        response = PasswordResetRequestView.as_view()(request)
        response.render()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(EmailOTP.objects.filter(purpose=EmailOTP.Purpose.PASSWORD_RESET).exists())
        self.assertEqual(self.emails, [])
        response.close()
        self.assertEqual(len(self.emails), 1)
