"""Serializers for parking pricing settings."""

from decimal import Decimal

from rest_framework import serializers

from pricing.models import PricingSetting


class PricingSettingSerializer(serializers.ModelSerializer):
    """Serialize and validate singleton pricing tiers as numeric JSON values."""

    charge_within_hour = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.00"),
        coerce_to_string=False,
    )
    charge_more_than_a_hour = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.00"),
        coerce_to_string=False,
    )
    charge_more_than_a_day = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.00"),
        coerce_to_string=False,
    )

    class Meta:
        model = PricingSetting
        fields = (
            "charge_within_hour",
            "charge_more_than_a_hour",
            "charge_more_than_a_day",
        )
