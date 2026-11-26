from django.urls import path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from .views import HealthCheckView

app_name = 'core'

urlpatterns = [
    path('health/', HealthCheckView.as_view(), name='health'),
    path('schema/', SpectacularAPIView.as_view(api_version='v1'), name='schema'),
    path(
        'docs/',
        SpectacularSwaggerView.as_view(url_name='v1:schema'),
        name='swagger-ui',
    ),
    path(
        'redoc/',
        SpectacularRedocView.as_view(url_name='v1:schema'),
        name='redoc',
    ),
]
