"""Django admin registration for ParkingLot model."""

from django.contrib import admin

from parking_lots.models import ParkingLot


@admin.register(ParkingLot)
class ParkingLotAdmin(admin.ModelAdmin):
    """Admin list configuration for parking lots."""

    list_display = ("id", "location", "open_status")
    list_filter = ("open_status",)
    search_fields = ("location",)
    ordering = ("id",)
