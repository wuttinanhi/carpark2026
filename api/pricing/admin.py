"""Django admin registration for PricingSetting model."""

from django.contrib import admin

from pricing.models import PricingSetting


@admin.register(PricingSetting)
class PricingSettingAdmin(admin.ModelAdmin):
    """Admin list configuration for pricing settings."""

    list_display = (
        "id",
        "charge_within_hour",
        "charge_more_than_a_hour",
        "charge_more_than_a_day",
        "updated_at",
    )
    ordering = ("id",)
