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


class ReservationRecordSerializer(serializers.Serializer):
    """Expanded reservation record including user, car, and parking lot details."""

    def to_representation(self, instance: Reservation) -> dict[str, Any]:
        """Serialize reservation alongside shareable user, car, and parking lot info."""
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
        }


class ReservationCreateSerializer(serializers.Serializer):
    """Validate payload for creating a new parking reservation."""

    car_id = serializers.IntegerField(min_value=1)
    parking_lot_id = serializers.IntegerField(min_value=1)
