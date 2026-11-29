import logging

from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger(__name__)


class AccountConflict(exceptions.APIException):
    status_code = status.HTTP_409_CONFLICT
    default_code = 'account_conflict'


class GoogleUnavailable(exceptions.APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = 'Google sign-in is currently unavailable.'
    default_code = 'google_unavailable'


def auth_exception_handler(exc, context):
    response = exception_handler(exc, context)
    errors = {}
    if response is None:
        logger.error('Unexpected authentication API error: %s', type(exc).__name__)
        response = Response(status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        message = 'The request could not be completed.'
    elif isinstance(exc, exceptions.ValidationError):
        message = 'Invalid request.'
        errors = response.data if isinstance(response.data, dict) else {'non_field_errors': response.data}
    else:
        message = response.data.get('detail', 'The request could not be completed.')
    response.data = {'success': False, 'message': message, 'errors': errors}
    return response
