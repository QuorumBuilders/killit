from collections.abc import Mapping

from django.core.validators import RegexValidator
from drf_spectacular.extensions import OpenApiSerializerExtension
from rest_framework import serializers

from core.models import User


class AuthRequest(serializers.Serializer):
    def to_internal_value(self, data):
        if isinstance(data, Mapping):
            unknown = data.keys() - self.fields.keys()
            if unknown:
                raise serializers.ValidationError({field: ['This field is not allowed.'] for field in sorted(unknown)})
        return super().to_internal_value(data)


class AuthRequestSchema(OpenApiSerializerExtension):
    target_class = AuthRequest
    match_subclasses = True

    def map_serializer(self, auto_schema, direction):
        schema = auto_schema._map_serializer(self.target, direction, bypass_extensions=True)
        schema['additionalProperties'] = False
        return schema


class SecretField(serializers.CharField):
    def __init__(self, **kwargs):
        super().__init__(write_only=True, trim_whitespace=False, **kwargs)

    def to_internal_value(self, data):
        if not isinstance(data, str):
            self.fail('invalid')
        return super().to_internal_value(data)


class PasswordField(SecretField):
    def __init__(self):
        super().__init__(max_length=128, style={'input_type': 'password'})


class NormalizedEmailField(serializers.EmailField):
    def to_internal_value(self, data):
        return User.objects.normalize_email(super().to_internal_value(data))


class EmailRequest(AuthRequest):
    email = NormalizedEmailField(max_length=User._meta.get_field('email').max_length)


def _confirm_password(attrs, field):
    if attrs[field] != attrs['password_confirmation']:
        raise serializers.ValidationError({'password_confirmation': ['Passwords do not match.']})
    return attrs


class RegistrationRequest(EmailRequest):
    password = PasswordField()
    password_confirmation = PasswordField()
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)

    def validate(self, attrs):
        return _confirm_password(attrs, 'password')


class VerifyEmailRequest(EmailRequest):
    otp = SecretField(min_length=6, max_length=6, validators=[RegexValidator(r'^[0-9]{6}$')])


class LoginRequest(EmailRequest):
    password = PasswordField()


class GoogleRequest(AuthRequest):
    id_token = SecretField(max_length=8192)


class RefreshRequest(AuthRequest):
    refresh = SecretField(max_length=4096)


class ResetPasswordRequest(VerifyEmailRequest):
    new_password = PasswordField()
    password_confirmation = PasswordField()

    def validate(self, attrs):
        return _confirm_password(attrs, 'new_password')


class ChangePasswordRequest(AuthRequest):
    current_password = PasswordField()
    new_password = PasswordField()
    password_confirmation = PasswordField()

    def validate(self, attrs):
        return _confirm_password(attrs, 'new_password')


class ProfileUpdateRequest(AuthRequest):
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)

    def update(self, instance, validated_data):
        for name, value in validated_data.items():
            setattr(instance, name, value)
        instance.save(update_fields=validated_data.keys())
        return instance


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'email', 'first_name', 'last_name', 'role', 'is_email_verified')
        read_only_fields = fields


class AuthMessageResponse(serializers.Serializer):
    success = serializers.BooleanField()
    message = serializers.CharField()
    data = serializers.DictField()


class VerificationRequiredSerializer(serializers.Serializer):
    verification_required = serializers.BooleanField()


class RegistrationResponse(AuthMessageResponse):
    data = VerificationRequiredSerializer()


class TokenPairSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()


class TokenResponse(AuthMessageResponse):
    data = TokenPairSerializer()


class ProfileResponse(AuthMessageResponse):
    data = ProfileSerializer()


class AuthErrorResponse(serializers.Serializer):
    success = serializers.BooleanField()
    message = serializers.CharField()
    errors = serializers.DictField(child=serializers.ListField(child=serializers.CharField()))
