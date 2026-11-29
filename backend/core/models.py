import uuid

from django.conf import settings
from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.core.validators import validate_email
from django.db import models
from django.db.models.functions import Lower, Trim


class UserRole(models.TextChoices):
    STUDENT = 'student', 'Student'
    ADMINISTRATOR = 'administrator', 'Administrator'


class UserManager(BaseUserManager):
    use_in_migrations = True

    @classmethod
    def normalize_email(cls, email):
        return (email or '').strip().lower()

    def get_by_natural_key(self, username):
        return super().get_by_natural_key(self.normalize_email(username))

    async def aget_by_natural_key(self, username):
        return await super().aget_by_natural_key(self.normalize_email(username))

    def _create_user(self, email, password, **extra_fields):
        email = self.normalize_email(email)
        validate_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault('role', UserRole.STUDENT)
        extra_fields.setdefault('is_staff', False)
        extra_fields.setdefault('is_superuser', False)
        if extra_fields['role'] not in UserRole.values:
            raise ValueError('Invalid application role.')
        if extra_fields['is_staff'] is not False or extra_fields['is_superuser'] is not False:
            raise ValueError('Use create_superuser to grant elevated privileges.')
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('role', UserRole.ADMINISTRATOR)
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        if (
            extra_fields['role'] != UserRole.ADMINISTRATOR
            or extra_fields['is_staff'] is not True
            or extra_fields['is_superuser'] is not True
        ):
            raise ValueError('A Super Admin must have the administrator role and both privilege flags.')
        return self._create_user(email, password, **extra_fields)


class User(AbstractUser):
    """Killit's custom user model."""

    Role = UserRole

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = None
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=13, choices=Role.choices, default=Role.STUDENT)
    is_email_verified = models.BooleanField(default=False)
    google_subject = models.CharField(max_length=255, unique=True, null=True, blank=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta(AbstractUser.Meta):
        constraints = [
            models.CheckConstraint(
                condition=~models.Q(email='') & models.Q(email=Lower(Trim('email'))),
                name='core_user_normalized_email',
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(role='administrator', is_staff=True, is_superuser=True)
                    | models.Q(role__in=['student', 'administrator'], is_staff=False, is_superuser=False)
                ),
                name='core_user_valid_privileges',
            ),
        ]

    def save(self, *args, **kwargs):
        self.email = type(self).objects.normalize_email(self.email)
        return super().save(*args, **kwargs)

    @classmethod
    def normalize_username(cls, username):
        return cls.objects.normalize_email(username)

    @property
    def is_active_student(self):
        return self.is_active and self.role == self.Role.STUDENT and not self.is_staff and not self.is_superuser

    @property
    def can_use_student_api(self):
        return self.is_active_student and self.is_email_verified


class EmailOTP(models.Model):
    class Purpose(models.TextChoices):
        VERIFICATION = 'verification', 'Email verification'
        PASSWORD_RESET = 'password_reset', 'Password reset'

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    purpose = models.CharField(max_length=14, choices=Purpose.choices)
    code_hash = models.CharField(max_length=64)
    salt = models.CharField(max_length=32)
    issued_at = models.DateTimeField()
    expires_at = models.DateTimeField()
    failed_attempts = models.PositiveSmallIntegerField(default=0)
    consumed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['user', 'purpose'], name='core_emailotp_unique_purpose'),
        ]
