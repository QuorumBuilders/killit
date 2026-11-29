from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from rest_framework.exceptions import AuthenticationFailed, PermissionDenied, ValidationError

from core.models import EmailOTP, User

from .errors import AccountConflict
from .otp import consume_otp, issue_otp
from .tokens import issue_tokens, revoke_refresh_tokens

GOOGLE_CONFLICT = 'This Google identity cannot be used with an existing account. Use the original sign-in method.'


def _validate_password(user, password, field):
    try:
        validate_password(password, user)
    except DjangoValidationError as exc:
        raise ValidationError({field: exc.messages}) from None


@transaction.atomic
def register_student(email, password, **names):
    _validate_password(User(email=email, **names), password, 'password')
    try:
        with transaction.atomic():
            user = User.objects.create_user(email, password, **names)
    except IntegrityError:
        if User.objects.filter(email=email).exists():
            raise AccountConflict('An account already exists for this email.') from None
        raise
    issue_otp(user, EmailOTP.Purpose.VERIFICATION)


def _unverified_student(email):
    user = User.objects.select_for_update().filter(email=email).first()
    if user and user.is_active_student and not user.is_email_verified:
        return user
    return None


@transaction.atomic
def verify_email(email, otp):
    user = _unverified_student(email)
    if not user or not consume_otp(user, EmailOTP.Purpose.VERIFICATION, otp):
        return False
    user.is_email_verified = True
    user.save(update_fields=['is_email_verified'])
    return True


@transaction.atomic
def resend_verification(email):
    user = _unverified_student(email)
    return issue_otp(user, EmailOTP.Purpose.VERIFICATION) if user else 0


@transaction.atomic
def login_student(email, password):
    user = User.objects.select_for_update().filter(email=email).first()
    if not user:
        make_password(password)
    if not user or not user.check_password(password) or not user.is_active_student:
        raise AuthenticationFailed('Invalid email or password.')
    if not user.is_email_verified:
        raise PermissionDenied('Verify your email before logging in.')
    return issue_tokens(user)


@transaction.atomic
def login_google_student(email, subject):
    try:
        user, _created = User.objects.select_for_update().get_or_create(
            email=email,
            defaults={
                'google_subject': subject,
                'is_email_verified': True,
                'password': make_password(None),
            },
        )
    except IntegrityError:
        if User.objects.filter(google_subject=subject).exists():
            raise AccountConflict(GOOGLE_CONFLICT) from None
        raise
    if user.google_subject != subject:
        raise AccountConflict(GOOGLE_CONFLICT)
    return issue_tokens(user)


def _password_account(email):
    user = User.objects.select_for_update().filter(email=email).first()
    if user and user.can_use_student_api and user.has_usable_password():
        return user
    return None


@transaction.atomic
def request_password_reset(email, *, schedule_delivery):
    user = _password_account(email)
    if user:
        issue_otp(user, EmailOTP.Purpose.PASSWORD_RESET, schedule_delivery=schedule_delivery)


def _replace_password(user, new_password):
    _validate_password(user, new_password, 'new_password')
    user.set_password(new_password)
    user.save(update_fields=['password'])
    revoke_refresh_tokens(user)


@transaction.atomic
def reset_password(email, otp, new_password):
    user = _password_account(email)
    if not user or not consume_otp(user, EmailOTP.Purpose.PASSWORD_RESET, otp):
        return False
    _replace_password(user, new_password)
    return True


@transaction.atomic
def change_password(user_id, current_password, new_password):
    user = User.objects.select_for_update().filter(pk=user_id).first()
    if not user or not user.can_use_student_api:
        raise PermissionDenied('A verified, active student account is required.')
    if not user.check_password(current_password):
        raise ValidationError({'current_password': ['Incorrect current password.']})
    _replace_password(user, new_password)
    EmailOTP.objects.filter(user=user, purpose=EmailOTP.Purpose.PASSWORD_RESET, consumed_at__isnull=True).delete()
