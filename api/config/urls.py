"""Root URL configuration for the Car Parking Reservation API."""

from django.contrib import admin
from django.urls import include, path

from core.views import HealthCheckView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", HealthCheckView.as_view(), name="health-check"),
    path("api/v1/", include("accounts.urls")),
    path("api/v1/", include("cars.urls")),
    path("api/v1/", include("parking_lots.urls")),
    path("api/v1/", include("pricing.urls")),
    path("api/v1/", include("reservations.urls")),
    path("api/v1/", include("payments.urls")),
    path("api/v1/", include("chat.urls")),
]
