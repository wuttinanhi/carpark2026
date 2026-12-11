"""Status enumerations for parking invoices."""

from django.db import models


class InvoiceStatus(models.TextChoices):
    """Closed lifecycle status set for billing invoices."""

    UNPAID = "UNPAID", "Unpaid"
    PAID = "PAID", "Paid"
    CANCELED = "CANCELED", "Canceled"
    REFUNDED = "REFUNDED", "Refunded"
