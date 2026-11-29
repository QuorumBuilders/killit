from functools import partial

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from google.auth import exceptions as google_exceptions
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from rest_framework.exceptions import AuthenticationFailed

from core.models import User

from .errors import GoogleUnavailable

INVALID_GOOGLE_TOKEN = 'Invalid Google ID token.'
GOOGLE_ISSUERS = ('accounts.google.com', 'https://accounts.google.com')


def verify_google_identity(raw_token):
    client_ids = settings.GOOGLE_OAUTH_CLIENT_IDS
    if not client_ids:
        raise GoogleUnavailable()

    try:
        request = partial(google_requests.Request(), timeout=5)
        claims = id_token.verify_oauth2_token(raw_token, request, audience=list(client_ids))
    except google_exceptions.TransportError:
        raise GoogleUnavailable() from None
    except (KeyError, TypeError, ValueError, google_exceptions.GoogleAuthError):
        raise AuthenticationFailed(INVALID_GOOGLE_TOKEN) from None

    subject = claims.get('sub')
    email = claims.get('email')
    if (
        claims.get('aud') not in client_ids
        or claims.get('iss') not in GOOGLE_ISSUERS
        or claims.get('email_verified') is not True
        or not isinstance(subject, str)
        or not subject.strip()
        or len(subject) > 255
        or not isinstance(email, str)
    ):
        raise AuthenticationFailed(INVALID_GOOGLE_TOKEN)

    email = User.objects.normalize_email(email)
    try:
        validate_email(email)
    except ValidationError:
        raise AuthenticationFailed(INVALID_GOOGLE_TOKEN) from None
    if len(email) > User._meta.get_field('email').max_length:
        raise AuthenticationFailed(INVALID_GOOGLE_TOKEN)
    return email, subject
