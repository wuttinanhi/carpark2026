"""Serializers for billing invoice representations."""

from typing import Any

from rest_framework import serializers

from accounts.serializers import UserShareableSerializer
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


class InvoiceWithUserSerializer(serializers.Serializer):
    """Expanded invoice record paired with shareable owner details."""

    def to_representation(self, instance: Invoice) -> dict[str, Any]:
        """Serialize invoice alongside shareable user details."""
        return {
            "invoice": InvoiceSerializer(instance).data,
            "user": UserShareableSerializer(instance.user).data,
        }
