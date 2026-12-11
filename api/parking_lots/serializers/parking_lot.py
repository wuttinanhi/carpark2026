"""Serializers for parking lot availability, occupancy details, and updates."""

from typing import Any

from rest_framework import serializers

from accounts.serializers import UserShareableSerializer
from cars.serializers import CarSerializer
from parking_lots.models import ParkingLot
from parking_lots.services import parking_lot_service


def _serialize_reservation_summary(reservation: Any) -> dict[str, Any]:
    """Serialize an active reservation object into the public Reservation shape."""
    datetime_field = serializers.DateTimeField()
    return {
        "id": reservation.id,
        "user_id": reservation.user_id,
        "car_id": reservation.car_id,
        "parking_lot_id": reservation.parking_lot_id,
        "start_time": (
            datetime_field.to_representation(reservation.start_time)
            if reservation.start_time is not None
            else None
        ),
        "end_time": (
            datetime_field.to_representation(reservation.end_time)
            if reservation.end_time is not None
            else None
        ),
    }


class ParkingLotAvailableSerializer(serializers.ModelSerializer):
    """Summary parking lot representation with computed availability flag."""

    available = serializers.SerializerMethodField()

    class Meta:
        model = ParkingLot
        fields = (
            "id",
            "location",
            "open_status",
            "available",
        )
        read_only_fields = fields

    def get_available(self, obj: ParkingLot) -> bool:
        """Compute live availability for the parking lot."""
        return parking_lot_service.is_parking_lot_available(obj)


class ParkingLotDetailSerializer(serializers.ModelSerializer):
    """Administrative parking lot representation including current occupancy details."""

    class Meta:
        model = ParkingLot
        fields = (
            "id",
            "location",
            "open_status",
        )

    def to_representation(self, instance: ParkingLot) -> dict[str, Any]:
        """Serialize lot metadata alongside active reservation, car, and user details."""
        active_reservation = parking_lot_service.get_active_reservation(instance)
        available = bool(instance.open_status and active_reservation is None)
        return {
            "id": instance.id,
            "location": instance.location,
            "open_status": instance.open_status,
            "available": available,
            "reservation": (
                _serialize_reservation_summary(active_reservation)
                if active_reservation is not None
                else None
            ),
            "car": (
                CarSerializer(active_reservation.car).data
                if active_reservation is not None and active_reservation.car is not None
                else None
            ),
            "user": (
                UserShareableSerializer(active_reservation.user).data
                if active_reservation is not None and active_reservation.user is not None
                else None
            ),
        }


class ParkingLotWriteSerializer(serializers.ModelSerializer):
    """Validate admin parking lot creation and update payloads."""

    location = serializers.CharField(min_length=1, max_length=100)
    open_status = serializers.BooleanField(default=True)

    class Meta:
        model = ParkingLot
        fields = (
            "location",
            "open_status",
        )

    def validate_location(self, value: str) -> str:
        """Trim location label and reject whitespace-only strings."""
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Location cannot be blank.")
        return cleaned
