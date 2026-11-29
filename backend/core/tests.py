from io import StringIO
from unittest.mock import patch
from uuid import UUID

from django.contrib.auth import authenticate, get_user_model
from django.core.management import call_command
from django.db import IntegrityError, connection, transaction
from django.test import SimpleTestCase, TestCase
from django.urls import reverse


class APITests(SimpleTestCase):
    def test_health_is_public_and_versioned(self):
        response = self.client.get(reverse('v1:health'))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {'status': 'ok'})
        self.assertEqual(response.renderer_context['request'].version, 'v1')

    def test_health_rejects_post(self):
        response = self.client.post(reverse('v1:health'))

        self.assertEqual(response.status_code, 405)

    def test_unknown_api_version_returns_not_found(self):
        response = self.client.get('/api/v2/health/')

        self.assertEqual(response.status_code, 404)

    def test_schema_documents_the_public_health_endpoint(self):
        response = self.client.get(
            reverse('v1:schema'), HTTP_ACCEPT='application/json',
        )

        self.assertEqual(response.status_code, 200)
        schema = response.json()
        self.assertEqual(schema['info']['title'], 'Killit API')
        operation = schema['paths']['/api/v1/health/']['get']
        self.assertIn('200', operation['responses'])
        security = operation.get('security', schema.get('security', []))
        self.assertTrue(not security or {} in security)

    def test_documentation_pages_use_the_versioned_schema(self):
        for url_name in ('v1:swagger-ui', 'v1:redoc'):
            with self.subTest(url_name=url_name):
                response = self.client.get(reverse(url_name))

                self.assertContains(response, reverse('v1:schema'))

    def test_schema_documents_auth_requests_responses_and_bearer(self):
        response = self.client.get(reverse('v1:schema'), HTTP_ACCEPT='application/json')
        schema = response.json()
        register = schema['paths']['/api/v1/auth/register/']['post']
        profile = schema['paths']['/api/v1/auth/me/']['patch']
        components = schema['components']

        self.assertTrue(not register.get('security') or {} in register['security'])
        self.assertIn('201', register['responses'])
        self.assertIn('409', register['responses'])
        self.assertIn('Retry-After', register['responses']['429']['headers'])
        fields = components['schemas']['RegistrationRequest']['properties']
        self.assertTrue(fields['password']['writeOnly'])
        self.assertNotIn('role', fields)
        self.assertEqual(profile['security'], [{'jwtAuth': []}])
        self.assertEqual(components['securitySchemes']['jwtAuth']['scheme'], 'bearer')
        profile_request = components['schemas']['PatchedProfileUpdateRequest']
        self.assertEqual(set(profile_request['properties']), {'first_name', 'last_name'})
        self.assertIs(profile_request['additionalProperties'], False)


class UserTests(TestCase):
    def test_custom_user_is_persisted_with_a_hashed_password(self):
        password = 'test-user-password-48267'
        created = get_user_model().objects.create_user(
            email='  Tester@EXAMPLE.COM  ', password=password,
        )
        user = get_user_model().objects.get(pk=created.pk)

        self.assertEqual(connection.vendor, 'postgresql')
        self.assertEqual(user._meta.label, 'core.User')
        self.assertIsInstance(user.pk, UUID)
        self.assertEqual(user.get_username(), 'tester@example.com')
        self.assertEqual(user.role, user.Role.STUDENT)
        self.assertFalse(user.is_email_verified)
        self.assertTrue(user.is_active)
        self.assertTrue(user.check_password(password))
        self.assertNotEqual(user.password, password)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)
        self.assertEqual(authenticate(email='TESTER@example.com', password=password), user)

    def test_super_admin_can_be_provisioned_by_management_command_without_an_admin_interface(self):
        password = 'test-admin-password-48267'
        with patch.dict('os.environ', {'DJANGO_SUPERUSER_PASSWORD': password}):
            call_command('createsuperuser', interactive=False, email='Admin@example.com', stdout=StringIO())
        user = get_user_model().objects.get(email='admin@example.com')

        self.assertEqual(user.role, user.Role.ADMINISTRATOR)
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertTrue(user.check_password(password))
        self.assertEqual(self.client.get('/admin/').status_code, 404)

    def test_duplicate_normalized_email_is_rejected_by_database(self):
        users = get_user_model().objects
        users.create_user('duplicate@example.com')
        with self.assertRaises(IntegrityError), transaction.atomic():
            users.create_user(' DUPLICATE@Example.COM ')

    def test_role_and_privileges_are_validated_by_manager_and_database(self):
        model = get_user_model()
        administrator = model.objects.create_user('admin@example.com', role=model.Role.ADMINISTRATOR)
        self.assertFalse(administrator.is_staff)
        self.assertFalse(administrator.is_superuser)
        with self.assertRaises(ValueError):
            model.objects.create_user('user@example.com', is_staff=True)
        with self.assertRaises(ValueError):
            model.objects.create_superuser('user@example.com', role=model.Role.STUDENT)
        for flags in ({'is_staff': True}, {'is_superuser': True}, {'is_staff': True, 'is_superuser': True}):
            with self.subTest(flags=flags), self.assertRaises(IntegrityError), transaction.atomic():
                model.objects.create(email='user@example.com', **flags)
