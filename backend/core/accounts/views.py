from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.exceptions import Throttled, ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.authentication import JWTAuthentication

from . import serializers, services
from .errors import auth_exception_handler
from .google import verify_google_identity
from .tokens import blacklist_refresh, rotate_refresh

INVALID_OTP = 'The code is invalid, expired, or no longer usable.'


def auth_schema(summary, *, request=None, response=serializers.AuthMessageResponse, success_code=200, errors=()):
    parameters = []
    if 429 in errors:
        parameters.append(OpenApiParameter('Retry-After', int, OpenApiParameter.HEADER, response=[429]))
    return extend_schema(
        summary=summary,
        tags=['authentication'],
        request=request,
        responses={
            success_code: response,
            **dict.fromkeys((*errors, 500), serializers.AuthErrorResponse),
        },
        parameters=parameters,
    )


def success(message, data=None, *, status_code=status.HTTP_200_OK, response_class=Response):
    return response_class({'success': True, 'message': message, 'data': data or {}}, status=status_code)


class AuthAPIView(APIView):
    throttle_classes = [ScopedRateThrottle]
    serializer_class = None

    def get_exception_handler(self):
        return auth_exception_handler

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        response['Cache-Control'] = 'no-store'
        return response

    def validated_data(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        return serializer.validated_data


class PublicAuthAPIView(AuthAPIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_authenticate_header(self, request):
        return JWTAuthentication().authenticate_header(request)


class RegistrationView(PublicAuthAPIView):
    serializer_class = serializers.RegistrationRequest
    throttle_scope = 'register'

    @auth_schema(
        'Register a student and request email verification',
        request=serializer_class, response=serializers.RegistrationResponse, success_code=201, errors=(400, 409, 429),
    )
    def post(self, request):
        data = self.validated_data(request)
        data.pop('password_confirmation')
        services.register_student(**data)
        return success(
            'Verify your email to finish registration.',
            {'verification_required': True},
            status_code=status.HTTP_201_CREATED,
        )


class VerifyEmailView(PublicAuthAPIView):
    serializer_class = serializers.VerifyEmailRequest
    throttle_scope = 'verify-email'

    @auth_schema('Verify a student email', request=serializer_class, errors=(400, 429))
    def post(self, request):
        if not services.verify_email(**self.validated_data(request)):
            raise ValidationError({'otp': [INVALID_OTP]})
        return success('Email verified. Log in to continue.')


class ResendVerificationView(PublicAuthAPIView):
    serializer_class = serializers.EmailRequest
    throttle_scope = 'resend-verification'

    @auth_schema('Request another verification code', request=serializer_class, errors=(400, 429))
    def post(self, request):
        wait = services.resend_verification(**self.validated_data(request))
        if wait:
            raise Throttled(wait=wait)
        return success('If verification is pending, a code will be sent.')


class LoginView(PublicAuthAPIView):
    serializer_class = serializers.LoginRequest
    throttle_scope = 'login'

    @auth_schema('Log in as a student', request=serializer_class, response=serializers.TokenResponse, errors=(400, 401, 403, 429))
    def post(self, request):
        return success('Logged in.', services.login_student(**self.validated_data(request)))


class GoogleLoginView(PublicAuthAPIView):
    serializer_class = serializers.GoogleRequest
    throttle_scope = 'google'

    @auth_schema(
        'Sign in with a verified Google ID token',
        request=serializer_class, response=serializers.TokenResponse, errors=(400, 401, 409, 429, 503),
    )
    def post(self, request):
        email, subject = verify_google_identity(self.validated_data(request)['id_token'])
        return success('Logged in.', services.login_google_student(email, subject))


class TokenRefreshView(PublicAuthAPIView):
    serializer_class = serializers.RefreshRequest
    throttle_scope = 'token-refresh'

    @auth_schema(
        'Rotate a student refresh token', request=serializer_class, response=serializers.TokenResponse, errors=(400, 401, 429),
    )
    def post(self, request):
        return success('Tokens refreshed.', rotate_refresh(self.validated_data(request)['refresh']))


class LogoutView(PublicAuthAPIView):
    serializer_class = serializers.RefreshRequest
    throttle_scope = 'logout'

    @auth_schema('Revoke a supplied refresh token', request=serializer_class, errors=(400, 401, 429))
    def post(self, request):
        blacklist_refresh(self.validated_data(request)['refresh'])
        return success('Logged out.')


class PasswordResetEmailResponse(Response):
    """Send after the response body so SMTP latency doesn't disclose account existence."""

    _delivery = None

    def schedule_delivery(self, delivery):
        if self.closed:
            delivery()
        else:
            self._delivery = delivery

    def close(self):
        super().close()
        delivery, self._delivery = self._delivery, None
        if delivery:
            delivery()


class PasswordResetRequestView(PublicAuthAPIView):
    serializer_class = serializers.EmailRequest
    throttle_scope = 'password-reset-request'

    @auth_schema('Request a password reset code', request=serializer_class, errors=(400, 429))
    def post(self, request):
        response = success(
            'If the account can reset its password, a code will be sent.',
            response_class=PasswordResetEmailResponse,
        )
        services.request_password_reset(**self.validated_data(request), schedule_delivery=response.schedule_delivery)
        return response


class PasswordResetConfirmView(PublicAuthAPIView):
    serializer_class = serializers.ResetPasswordRequest
    throttle_scope = 'password-reset-confirm'

    @auth_schema('Reset a password using an email code', request=serializer_class, errors=(400, 429))
    def post(self, request):
        data = self.validated_data(request)
        data.pop('password_confirmation')
        if not services.reset_password(**data):
            raise ValidationError({'otp': [INVALID_OTP]})
        return success('Password reset. Log in again to continue.')


class PasswordChangeView(AuthAPIView):
    serializer_class = serializers.ChangePasswordRequest
    throttle_scope = 'password-change'

    @auth_schema('Change the signed-in student password', request=serializer_class, errors=(400, 401, 403, 429))
    def post(self, request):
        data = self.validated_data(request)
        data.pop('password_confirmation')
        services.change_password(request.user.pk, **data)
        return success('Password changed. Log in again to continue.')


class ProfileView(AuthAPIView):
    @auth_schema('Get the signed-in student profile', response=serializers.ProfileResponse, errors=(401, 403))
    def get(self, request):
        return success('Profile retrieved.', serializers.ProfileSerializer(request.user).data)

    @auth_schema(
        'Update the signed-in student name',
        request=serializers.ProfileUpdateRequest, response=serializers.ProfileResponse, errors=(400, 401, 403),
    )
    def patch(self, request):
        serializer = serializers.ProfileUpdateRequest(request.user, data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return success('Profile updated.', serializers.ProfileSerializer(user).data)
