from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import migrations, models


def prepare_accounts(apps, schema_editor):
    users = apps.get_model('core', 'User').objects.using(schema_editor.connection.alias)
    seen = set()
    for user in users.all().iterator():
        email = user.email.strip().lower()
        try:
            validate_email(email)
        except ValidationError:
            raise ValueError('Assign a valid email to every legacy user before migrating accounts.') from None
        if len(email) > 254 or email in seen:
            raise ValueError('Resolve duplicate or overlong normalized legacy emails before migrating accounts.')
        if user.is_staff != user.is_superuser:
            raise ValueError('Resolve mismatched staff and superuser flags before migrating accounts.')

        seen.add(email)
        users.filter(pk=user.pk).update(
            email=email,
            role='administrator' if user.is_superuser else 'student',
        )


class Migration(migrations.Migration):
    dependencies = [('core', '0001_initial')]

    operations = [
        migrations.AddField(
            model_name='user',
            name='role',
            field=models.CharField(
                choices=[('student', 'Student'), ('administrator', 'Administrator')],
                default='student',
                max_length=13,
            ),
        ),
        migrations.RunPython(prepare_accounts),
    ]
