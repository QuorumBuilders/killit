from uuid import UUID

from django.contrib.auth.models import update_last_login
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken

from core.models import User

INVALID_REFRESH = 'Invalid or expired refresh token.'


def issue_tokens(user):
    """Issue tokens while holding the account row lock."""
    if not user.can_use_student_api:
        raise AuthenticationFailed('A verified, active student account is required.')
    refresh = RefreshToken.for_user(user)
    update_last_login(None, user)
    return {'access': str(refresh.access_token), 'refresh': str(refresh)}


def _lock_refresh_owner(raw_token):
    try:
        token = RefreshToken(raw_token)
        user_id = UUID(str(token[api_settings.USER_ID_CLAIM]))
    except (TokenError, KeyError, ValueError):
        raise AuthenticationFailed(INVALID_REFRESH) from None

    user = User.objects.select_for_update().filter(pk=user_id).first()
    if not user:
        raise AuthenticationFailed(INVALID_REFRESH)
    return user


@transaction.atomic
def rotate_refresh(raw_token):
    user = _lock_refresh_owner(raw_token)
    if not user.can_use_student_api:
        raise AuthenticationFailed(INVALID_REFRESH)
    try:
        return TokenRefreshSerializer().validate({'refresh': raw_token})
    except TokenError:
        raise AuthenticationFailed(INVALID_REFRESH) from None


@transaction.atomic
def blacklist_refresh(raw_token):
    _lock_refresh_owner(raw_token)
    try:
        RefreshToken(raw_token).blacklist()
    except TokenError:
        raise AuthenticationFailed(INVALID_REFRESH) from None


def revoke_refresh_tokens(user):
    """Blacklist unexpired refresh tokens while holding the account row lock."""
    outstanding = OutstandingToken.objects.filter(user=user, expires_at__gt=timezone.now())
    BlacklistedToken.objects.bulk_create(
        (BlacklistedToken(token_id=pk) for pk in outstanding.values_list('pk', flat=True)),
        ignore_conflicts=True,
    )
