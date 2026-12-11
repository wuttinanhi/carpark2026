"""Parking lot availability, lookup, and CRUD services."""

from typing import Any

from django.apps import apps
from django.db.models import QuerySet
from rest_framework.exceptions import NotFound

from core.exceptions import DomainConflictError
from parking_lots.models import ParkingLot


def get_active_reservation(parking_lot: ParkingLot) -> Any | None:
    """Return the active (unended) reservation for a parking lot, or None."""
    if not apps.is_installed("reservations"):
        return None
    reservation_model = apps.get_model("reservations", "Reservation")
    return (
        reservation_model.objects.filter(parking_lot=parking_lot, end_time__isnull=True)
        .select_related("user", "car")
        .first()
    )


def is_parking_lot_available(parking_lot: ParkingLot) -> bool:
    """Return True only when the parking lot is open and has no active reservation."""
    return bool(parking_lot.open_status and get_active_reservation(parking_lot) is None)


def get_parking_lot_by_id_or_404(parking_lot_id: int) -> ParkingLot:
    """Fetch a parking lot by primary key or raise NotFound."""
    parking_lot = ParkingLot.objects.filter(pk=parking_lot_id).first()
    if parking_lot is None:
        raise NotFound("Parking lot not found.")
    return parking_lot


def list_parking_lots() -> QuerySet[ParkingLot]:
    """Return all parking lots ordered by ID."""
    return ParkingLot.objects.all().order_by("id")


def create_parking_lot(location: str, open_status: bool = True) -> ParkingLot:
    """Create and return a new parking lot."""
    return ParkingLot.objects.create(location=location, open_status=open_status)


def update_parking_lot(
    parking_lot: ParkingLot,
    validated_data: dict[str, Any],
) -> ParkingLot:
    """Apply validated updates to a parking lot and persist changed columns."""
    updated_fields: list[str] = []
    for field in ("location", "open_status"):
        if field in validated_data:
            setattr(parking_lot, field, validated_data[field])
            updated_fields.append(field)

    if updated_fields:
        parking_lot.save(update_fields=updated_fields)

    return parking_lot


def delete_parking_lot(parking_lot: ParkingLot) -> None:
    """Delete an unoccupied parking lot, or raise DomainConflictError if occupied."""
    if get_active_reservation(parking_lot) is not None:
        raise DomainConflictError("Parking lot is currently occupied.")
    parking_lot.delete()
