"""Serializer for administrator updates to billing invoices."""

from decimal import Decimal

from rest_framework import serializers

from payments.enums import InvoiceStatus


class AdminInvoiceUpdateSerializer(serializers.Serializer):
    """Validate admin updates to invoice charge_amount, status, and description."""

    charge_amount = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.00"),
        coerce_to_string=False,
        required=False,
    )
    status = serializers.ChoiceField(
        choices=InvoiceStatus.choices,
        required=False,
    )
    description = serializers.CharField(
        max_length=255,
        allow_blank=True,
        required=False,
    )
