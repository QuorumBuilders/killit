import uuid

import django.db.models.deletion
import django.db.models.functions.text
from django.conf import settings
from django.db import migrations, models

import core.models


CONVERT_USER_IDS = '''
DO $$
DECLARE
    user_fk record;
    restore_statements text[] := '{}';
    restore_statement text;
BEGIN
    LOCK TABLE core_user IN ACCESS EXCLUSIVE MODE;

    FOR user_fk IN
        SELECT constraint_row.conrelid::regclass AS table_name,
               constraint_row.conname AS constraint_name,
               attribute.attname AS column_name,
               pg_get_constraintdef(constraint_row.oid) AS definition
        FROM pg_constraint AS constraint_row
        JOIN pg_attribute AS attribute
          ON attribute.attrelid = constraint_row.conrelid
         AND attribute.attnum = constraint_row.conkey[1]
        WHERE constraint_row.contype = 'f'
          AND constraint_row.confrelid = 'core_user'::regclass
          AND constraint_row.confkey = ARRAY[
                (SELECT attnum FROM pg_attribute
                 WHERE attrelid = 'core_user'::regclass AND attname = 'id')
          ]
    LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', user_fk.table_name, user_fk.constraint_name);
        EXECUTE format(
            'ALTER TABLE %s ALTER COLUMN %I TYPE uuid USING lpad(to_hex(%I), 32, ''0'')::uuid',
            user_fk.table_name, user_fk.column_name, user_fk.column_name
        );
        restore_statements := array_append(restore_statements, format(
            'ALTER TABLE %s ADD CONSTRAINT %I %s',
            user_fk.table_name, user_fk.constraint_name, user_fk.definition
        ));
    END LOOP;

    ALTER TABLE core_user ALTER COLUMN id DROP IDENTITY IF EXISTS;
    ALTER TABLE core_user ALTER COLUMN id DROP DEFAULT;
    ALTER TABLE core_user ALTER COLUMN id TYPE uuid USING lpad(to_hex(id), 32, '0')::uuid;

    FOREACH restore_statement IN ARRAY restore_statements LOOP
        EXECUTE restore_statement;
    END LOOP;
END;
$$;
'''


class Migration(migrations.Migration):
    dependencies = [
        ('admin', '0003_logentry_add_action_flag_choices'),
        ('core', '0002_prepare_account_data'),
    ]
    run_before = [('token_blacklist', '0001_initial')]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[migrations.RunSQL(CONVERT_USER_IDS)],
            state_operations=[
                migrations.AlterField(
                    model_name='user',
                    name='id',
                    field=models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False),
                ),
            ],
        ),
        migrations.RemoveField(model_name='user', name='username'),
        migrations.AlterField(model_name='user', name='email', field=models.EmailField(max_length=254, unique=True)),
        migrations.AddField(
            model_name='user', name='is_email_verified', field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='user',
            name='google_subject',
            field=models.CharField(blank=True, max_length=255, null=True, unique=True),
        ),
        migrations.AlterModelManagers(name='user', managers=[('objects', core.models.UserManager())]),
        migrations.AddConstraint(
            model_name='user',
            constraint=models.CheckConstraint(
                condition=(
                    ~models.Q(email='')
                    & models.Q(email=django.db.models.functions.text.Lower(django.db.models.functions.text.Trim('email')))
                ),
                name='core_user_normalized_email',
            ),
        ),
        migrations.AddConstraint(
            model_name='user',
            constraint=models.CheckConstraint(
                condition=(
                    models.Q(role='administrator', is_staff=True, is_superuser=True)
                    | models.Q(role__in=['student', 'administrator'], is_staff=False, is_superuser=False)
                ),
                name='core_user_valid_privileges',
            ),
        ),
        migrations.CreateModel(
            name='EmailOTP',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('purpose', models.CharField(
                    choices=[('verification', 'Email verification'), ('password_reset', 'Password reset')], max_length=14,
                )),
                ('code_hash', models.CharField(max_length=64)),
                ('salt', models.CharField(max_length=32)),
                ('issued_at', models.DateTimeField()),
                ('expires_at', models.DateTimeField()),
                ('failed_attempts', models.PositiveSmallIntegerField(default=0)),
                ('consumed_at', models.DateTimeField(blank=True, null=True)),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'constraints': [models.UniqueConstraint(fields=['user', 'purpose'], name='core_emailotp_unique_purpose')],
            },
        ),
    ]
