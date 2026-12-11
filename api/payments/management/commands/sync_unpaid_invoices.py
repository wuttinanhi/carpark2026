"""Management command to reconcile unpaid invoices against Stripe PaymentIntents."""

from django.core.management.base import BaseCommand

from payments.services import sync_unpaid_invoices


class Command(BaseCommand):
    """Poll Stripe for unpaid invoices with PaymentIntents and mark paid ones PAID."""

    help = "Sync unpaid invoices with Stripe PaymentIntent statuses."

    def handle(self, *args, **options) -> None:
        """Execute one unpaid-invoice synchronization pass."""
        updated_count = sync_unpaid_invoices()
        self.stdout.write(
            self.style.SUCCESS(
                f"Unpaid invoice sync complete. Updated {updated_count} invoice(s)."
            )
        )
