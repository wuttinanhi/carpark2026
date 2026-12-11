"""Idempotent management command to ensure default pricing settings exist."""

from django.core.management.base import BaseCommand

from pricing.services import PricingService


class Command(BaseCommand):
    """Create the default PricingSetting singleton record if none exists."""

    help = "Idempotently create default pricing settings."

    def handle(self, *args, **options) -> None:
        """Ensure the default singleton pricing record exists."""
        setting = PricingService.get_or_create_default()
        self.stdout.write(self.style.SUCCESS(f"Pricing defaults ready: {setting}"))
