"""Django admin registration for Reservation model."""

from django.contrib import admin

from reservations.models import Reservation


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    """Admin list configuration for parking reservations."""

    list_display = ("id", "user", "car", "parking_lot", "start_time", "end_time")
    list_filter = ("end_time",)
    search_fields = (
        "user__email",
        "user__username",
        "car__license_plate",
        "parking_lot__location",
    )
    ordering = ("id",)
