"""Singleton pricing settings service."""

from decimal import Decimal

from django.db import transaction

from pricing.models import PricingSetting

DEFAULT_CHARGE_WITHIN_HOUR = Decimal("0.00")
DEFAULT_CHARGE_MORE_THAN_A_HOUR = Decimal("10.00")
DEFAULT_CHARGE_MORE_THAN_A_DAY = Decimal("100.00")


class PricingService:
    """Manage retrieval and updates of the singleton PricingSetting record."""

    @staticmethod
    @transaction.atomic
    def get_or_create_default() -> PricingSetting:
        """Return the singleton pricing record, creating defaults if none exists."""
        setting = PricingSetting.objects.order_by("id").first()
        if setting is not None:
            return setting
        return PricingSetting.objects.create(
            charge_within_hour=DEFAULT_CHARGE_WITHIN_HOUR,
            charge_more_than_a_hour=DEFAULT_CHARGE_MORE_THAN_A_HOUR,
            charge_more_than_a_day=DEFAULT_CHARGE_MORE_THAN_A_DAY,
        )

    @staticmethod
    @transaction.atomic
    def update_settings(
        charge_within_hour: Decimal,
        charge_more_than_a_hour: Decimal,
        charge_more_than_a_day: Decimal,
    ) -> PricingSetting:
        """Update and persist the singleton pricing configuration."""
        setting = PricingService.get_or_create_default()
        setting.charge_within_hour = charge_within_hour
        setting.charge_more_than_a_hour = charge_more_than_a_hour
        setting.charge_more_than_a_day = charge_more_than_a_day
        setting.save(
            update_fields=[
                "charge_within_hour",
                "charge_more_than_a_hour",
                "charge_more_than_a_day",
                "updated_at",
            ]
        )
        return setting
