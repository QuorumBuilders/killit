import logging

from django.core.mail import send_mail

from core.models import EmailOTP

logger = logging.getLogger(__name__)

SUBJECTS = {
    EmailOTP.Purpose.VERIFICATION: 'Verify your Killit email',
    EmailOTP.Purpose.PASSWORD_RESET: 'Reset your Killit password',
}


def send_otp(email, purpose, code):
    try:
        sent = send_mail(
            subject=SUBJECTS[purpose],
            message=f'Your Killit code is {code}. It expires in 10 minutes. Do not share this code.',
            from_email=None,
            recipient_list=[email],
        )
    except (ImportError, OSError, ValueError):
        sent = 0
    if not sent:
        logger.warning('Could not deliver a Killit account email.')
