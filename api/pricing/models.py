"""PricingSetting singleton model for parking rate tiers."""

from decimal import Decimal

from django.db import models


class PricingSetting(models.Model):
    """Singleton parking fee configuration in THB."""

    charge_within_hour = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    charge_more_than_a_hour = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("10.00"),
    )
    charge_more_than_a_day = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("100.00"),
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "pricing_settings"
        ordering = ["id"]

    def __str__(self) -> str:
        """Return a readable summary of the pricing tiers."""
        return (
            f"within_hour={self.charge_within_hour}, "
            f"more_than_a_hour={self.charge_more_than_a_hour}, "
            f"more_than_a_day={self.charge_more_than_a_day}"
        )
