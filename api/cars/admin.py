"""Django admin registration for Car model."""

from django.contrib import admin

from cars.models import Car


@admin.register(Car)
class CarAdmin(admin.ModelAdmin):
    """Admin list configuration for registered cars."""

    list_display = ("id", "license_plate", "car_type", "owner", "created_at")
    search_fields = ("license_plate", "car_type", "owner__email", "owner__username")
    ordering = ("id",)
