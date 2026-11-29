import secrets
from datetime import timedelta
from functools import partial
from math import ceil

from django.db import transaction
from django.utils import timezone
from django.utils.crypto import constant_time_compare, salted_hmac

from core.models import EmailOTP

from .mail import send_otp

OTP_LIFETIME = timedelta(minutes=10)
OTP_COOLDOWN = timedelta(seconds=60)
OTP_MAX_ATTEMPTS = 5


def _digest(challenge, code):
    return salted_hmac(
        'core.accounts.email_otp',
        f'{challenge.user_id}:{challenge.purpose}:{challenge.salt}:{code}',
        algorithm='sha256',
    ).hexdigest()


def issue_otp(user, purpose, *, schedule_delivery=None):
    """Replace a challenge under the caller's user row lock; return any cooldown in seconds."""
    now = timezone.now()
    challenge = EmailOTP.objects.filter(user=user, purpose=purpose).first()
    if challenge:
        wait = (challenge.issued_at + OTP_COOLDOWN - now).total_seconds()
        if wait > 0:
            return ceil(wait)
    else:
        challenge = EmailOTP(user=user, purpose=purpose)

    code = f'{secrets.randbelow(1_000_000):06d}'
    while challenge.code_hash and constant_time_compare(_digest(challenge, code), challenge.code_hash):
        code = f'{secrets.randbelow(1_000_000):06d}'
    challenge.salt = secrets.token_hex(16)
    challenge.code_hash = _digest(challenge, code)
    challenge.issued_at = now
    challenge.expires_at = now + OTP_LIFETIME
    challenge.failed_attempts = 0
    challenge.consumed_at = None
    challenge.save()
    delivery = partial(send_otp, user.email, purpose, code)
    transaction.on_commit(partial(schedule_delivery, delivery) if schedule_delivery else delivery)
    return 0


def consume_otp(user, purpose, code):
    """Check and consume a challenge under the caller's user row lock."""
    challenge = EmailOTP.objects.filter(user=user, purpose=purpose).first()
    now = timezone.now()
    if (
        not challenge
        or challenge.consumed_at is not None
        or challenge.expires_at <= now
        or challenge.failed_attempts >= OTP_MAX_ATTEMPTS
    ):
        return False

    if not constant_time_compare(_digest(challenge, code), challenge.code_hash):
        challenge.failed_attempts += 1
        challenge.save(update_fields=['failed_attempts'])
        return False

    challenge.consumed_at = now
    challenge.save(update_fields=['consumed_at'])
    return True
