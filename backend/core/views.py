from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


class HealthCheckView(APIView):
    """Report whether the application can serve requests."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(
        summary='Check application health',
        tags=['health'],
        responses={
            200: inline_serializer(
                name='HealthResponse',
                fields={'status': serializers.ChoiceField(choices=['ok'])},
            ),
        },
    )
    def get(self, request):
        return Response({'status': 'ok'})
