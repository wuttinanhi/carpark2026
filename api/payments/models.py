"""Invoice model for reservation billing records."""

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from payments.enums import InvoiceStatus


class Invoice(models.Model):
    """Billing invoice generated when a parking reservation ends."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="invoices",
    )
    reservation = models.ForeignKey(
        "reservations.Reservation",
        on_delete=models.CASCADE,
        related_name="invoices",
    )
    invoice_uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    create_date = models.DateTimeField(default=timezone.now)
    stripe_payment_intent_id = models.CharField(max_length=100, null=True, blank=True)
    charge_amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=20,
        choices=InvoiceStatus.choices,
        default=InvoiceStatus.UNPAID,
    )
    description = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        db_table = "invoices"
        ordering = ["id"]

    def __str__(self) -> str:
        """Return a readable summary of the invoice."""
        return f"Invoice {self.invoice_uuid} ({self.status}: {self.charge_amount} THB)"
