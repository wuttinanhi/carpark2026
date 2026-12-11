"""Serializers for billing invoice representations."""

from rest_framework import serializers

from payments.models import Invoice


class InvoiceSerializer(serializers.ModelSerializer):
    """Serialize invoice records with numeric charge_amount for JSON clients."""

    charge_amount = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        coerce_to_string=False,
    )

    class Meta:
        model = Invoice
        fields = (
            "id",
            "invoice_uuid",
            "user_id",
            "reservation_id",
            "create_date",
            "charge_amount",
            "status",
            "description",
        )
        read_only_fields = fields
