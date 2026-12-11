"""Serializers for reservation payloads, records, and creation."""

from typing import Any

from rest_framework import serializers

from accounts.serializers import UserShareableSerializer
from cars.serializers import CarSerializer
from parking_lots.serializers import ParkingLotAvailableSerializer
from reservations.models import Reservation


class ReservationSerializer(serializers.ModelSerializer):
    """Flat representation of a parking reservation."""

    class Meta:
        model = Reservation
        fields = (
            "id",
            "user_id",
            "car_id",
            "parking_lot_id",
            "start_time",
            "end_time",
        )
        read_only_fields = fields


def _get_latest_invoice_uuid(instance: Reservation) -> str | None:
    """Return the UUID string of the reservation's latest invoice, or None if unpaid/absent."""
    invoices = list(instance.invoices.all())
    if not invoices:
        return None
    return str(invoices[-1].invoice_uuid)


class ReservationRecordSerializer(serializers.Serializer):
    """Expanded reservation record including user, car, parking lot, and invoice UUID."""

    def to_representation(self, instance: Reservation) -> dict[str, Any]:
        """Serialize reservation alongside shareable user, car, lot, and latest invoice UUID."""
        return {
            "reservation": ReservationSerializer(instance).data,
            "user": (
                UserShareableSerializer(instance.user).data
                if instance.user is not None
                else None
            ),
            "car": (
                CarSerializer(instance.car).data
                if instance.car is not None
                else None
            ),
            "parking_lot": (
                ParkingLotAvailableSerializer(instance.parking_lot).data
                if instance.parking_lot is not None
                else None
            ),
            "invoice_uuid": _get_latest_invoice_uuid(instance),
        }


class ReservationCreateSerializer(serializers.Serializer):
    """Validate payload for creating a new parking reservation."""

    car_id = serializers.IntegerField(min_value=1)
    parking_lot_id = serializers.IntegerField(min_value=1)
