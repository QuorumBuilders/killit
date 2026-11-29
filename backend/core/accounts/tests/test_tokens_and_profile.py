from datetime import timedelta

from django.urls import reverse
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken, UntypedToken

from core.models import User

from .base import AuthAPITestCase


class JWTTests(AuthAPITestCase):
    def test_login_issues_only_expected_claims_and_records_last_login(self):
        user = self.student()
        response = self.login(self.email.upper())
        tokens = self.assert_success(response)
        self.assertEqual(response['Cache-Control'], 'no-store')
        for token, token_type, seconds in (
            (AccessToken(tokens['access']), 'access', 900),
            (RefreshToken(tokens['refresh']), 'refresh', 604800),
        ):
            self.assertEqual(token['token_type'], token_type)
            self.assertEqual(token['exp'] - token['iat'], seconds)
            self.assertEqual(token['user_id'], str(user.pk))
            self.assertEqual(set(token.payload), {'user_id', 'iat', 'exp', 'jti', 'token_type'})
        self.assertIsNotNone(User.objects.get(pk=user.pk).last_login)
        self.assertEqual(OutstandingToken.objects.filter(user=user).count(), 1)

    def test_invalid_password_unknown_email_and_inactive_account_have_the_same_response(self):
        self.student()
        self.student('inactive@example.com', is_active=False)
        invalid = self.login(password='wrong-password')
        unknown = self.login(email='unknown@example.com')
        inactive = self.login(email='inactive@example.com')
        for response in (invalid, unknown, inactive):
            self.assert_error(response, 401)
            self.assertEqual(response.json(), invalid.json())
        self.assertFalse(OutstandingToken.objects.exists())

    def test_unverified_accounts_cannot_login(self):
        self.student(is_email_verified=False)
        self.assert_error(self.login(), 403)
        self.assertFalse(OutstandingToken.objects.exists())

    def test_administrators_and_super_admins_cannot_use_student_auth(self):
        administrator = self.student(role=User.Role.ADMINISTRATOR)
        super_admin = User.objects.create_superuser(
            'super@example.com', self.password, is_email_verified=True,
        )
        for user in (administrator, super_admin):
            self.assert_error(self.login(email=user.email), 401)
        self.assertFalse(OutstandingToken.objects.exists())
        for user in (administrator, super_admin):
            with self.subTest(role=user.role, is_staff=user.is_staff):
                refresh = RefreshToken.for_user(user)
                header = {'HTTP_AUTHORIZATION': f'Bearer {refresh.access_token}'}
                self.assert_error(self.client.get(reverse('v1:me'), **header), 403)
                self.assert_error(self.post_auth('token-refresh', {'refresh': str(refresh)}), 401)

    def test_refresh_rotates_and_blacklists_the_old_token(self):
        user = self.student()
        original = self.assert_success(self.login())
        rotated = self.assert_success(self.post_auth('token-refresh', {'refresh': original['refresh']}))
        self.assertNotEqual(original, rotated)
        self.assertNotEqual(original['refresh'], rotated['refresh'])
        self.assertTrue(BlacklistedToken.objects.filter(token__jti=UntypedToken(original['refresh'])['jti']).exists())
        self.assertTrue(OutstandingToken.objects.filter(user=user, jti=RefreshToken(rotated['refresh'])['jti']).exists())
        self.assert_error(self.post_auth('token-refresh', {'refresh': original['refresh']}), 401)
        self.assert_success(self.post_auth('token-refresh', {'refresh': rotated['refresh']}))

    def test_refresh_rejects_malformed_access_and_expired_tokens(self):
        self.student()
        tokens = self.assert_success(self.login())
        expired = RefreshToken(tokens['refresh'])
        expired.set_exp(lifetime=timedelta(seconds=-1))
        for token in ('invalid', tokens['access'], str(expired)):
            with self.subTest(token_kind=token == 'invalid'):
                self.assert_error(self.post_auth('token-refresh', {'refresh': token}), 401)
        self.assertFalse(BlacklistedToken.objects.exists())

    def test_logout_only_revokes_the_supplied_refresh_token(self):
        self.student()
        session = self.assert_success(self.login())
        other_session = self.assert_success(self.login())
        self.assert_success(self.post_auth('logout', {'refresh': session['refresh']}))
        self.assert_error(self.post_auth('logout', {'refresh': session['refresh']}), 401)
        self.assert_error(self.post_auth('token-refresh', {'refresh': session['refresh']}), 401)
        self.assert_success(self.post_auth('token-refresh', {'refresh': other_session['refresh']}))

    def test_access_and_refresh_use_current_account_state(self):
        for index, (fields, profile_status) in enumerate((
            ({'is_active': False}, 401),
            ({'is_email_verified': False}, 403),
            ({'role': User.Role.ADMINISTRATOR}, 403),
        )):
            with self.subTest(fields=fields):
                user = self.student(f'student{index}@example.com')
                tokens = self.assert_success(self.login(user.email))
                User.objects.filter(pk=user.pk).update(**fields)
                header = {'HTTP_AUTHORIZATION': f"Bearer {tokens['access']}"}
                self.assert_error(self.client.get(reverse('v1:me'), **header), profile_status)
                self.assert_error(self.post_auth('token-refresh', {'refresh': tokens['refresh']}), 401)


class ProfileTests(AuthAPITestCase):
    def setUp(self):
        super().setUp()
        self.user = self.student(first_name='Ada', last_name='Okoye')
        self.url = reverse('v1:me')

    def authenticate_student(self):
        tokens = self.assert_success(self.login())
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")

    def test_profile_requires_an_access_token_not_a_django_session(self):
        response = self.client.get(self.url)
        self.assert_error(response, 401)
        self.assertTrue(response['WWW-Authenticate'].startswith('Bearer '))
        self.client.force_login(self.user)
        self.assert_error(self.client.patch(self.url, {'first_name': 'Changed'}, format='json'), 401)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, 'Ada')

    def test_profile_retrieval_and_partial_name_update_only_affect_current_student(self):
        other = self.student('other@example.com', first_name='Nia')
        self.authenticate_student()
        before = self.assert_success(self.client.get(self.url))
        self.assertEqual(before, {
            'id': str(self.user.pk), 'email': self.email, 'first_name': 'Ada', 'last_name': 'Okoye',
            'role': 'student', 'is_email_verified': True,
        })
        updated = self.assert_success(self.client.patch(self.url, {'first_name': ' Amara '}, format='json'))
        self.assertEqual(updated, {**before, 'first_name': 'Amara'})
        self.user.refresh_from_db()
        other.refresh_from_db()
        self.assertEqual(self.user.first_name, 'Amara')
        self.assertEqual(other.first_name, 'Nia')

    def test_profile_rejects_protected_fields_without_saving_any_changes(self):
        self.authenticate_student()
        protected = {
            'email': 'new@example.com', 'role': 'administrator', 'is_active': False,
            'is_email_verified': False, 'is_staff': True, 'is_superuser': True, 'id': str(self.user.pk),
        }
        response = self.client.patch(self.url, {**protected, 'first_name': 'Changed'}, format='json')
        self.assert_error(response, 400)
        self.assertEqual(set(response.json()['errors']), set(protected))
        self.user.refresh_from_db()
        self.assertEqual((self.user.email, self.user.first_name, self.user.role), (self.email, 'Ada', 'student'))
        self.assertTrue(self.user.can_use_student_api)
