from django.contrib.auth import get_user_model
from django.db import connection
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


class UserTests(TestCase):
    def test_custom_user_is_persisted_with_a_hashed_password(self):
        password = 'test-user-password-48267'
        created = get_user_model().objects.create_user(
            username='tester', email='tester@example.com', password=password,
        )
        user = get_user_model().objects.get(pk=created.pk)

        self.assertEqual(connection.vendor, 'postgresql')
        self.assertEqual(user._meta.label, 'core.User')
        self.assertTrue(user.check_password(password))
        self.assertNotEqual(user.password, password)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_superuser_can_manage_custom_users_in_the_admin(self):
        password = 'test-admin-password-48267'
        user = get_user_model().objects.create_superuser(
            username='administrator', email='admin@example.com', password=password,
        )

        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)
        self.assertTrue(self.client.login(username=user.username, password=password))
        response = self.client.get(reverse('admin:core_user_changelist'))

        self.assertContains(response, user.username)
