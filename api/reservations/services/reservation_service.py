"""Reservation domain services with atomic creation and billing on completion."""

from django.db import transaction
from django.db.models import QuerySet
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied

from accounts.models import User
from cars.models import Car
from cars.services import ensure_car_owner
from core.exceptions import DomainConflictError
from parking_lots.models import ParkingLot
from payments.models import Invoice
from payments.services import create_invoice_for_reservation
from reservations.models import Reservation


class ReservationService:
    """Manage reservation lookup, creation validation, and completion billing."""

    @staticmethod
    def get_reservation_by_id_or_404(reservation_id: int) -> Reservation:
        """Fetch a reservation with related entities by ID or raise NotFound."""
        reservation = (
            Reservation.objects.select_related("user", "car", "car__owner", "parking_lot")
            .prefetch_related("invoices")
            .filter(pk=reservation_id)
            .first()
        )
        if reservation is None:
            raise NotFound("Reservation not found.")
        return reservation

    @staticmethod
    def list_user_reservations(user: User) -> QuerySet[Reservation]:
        """Return reservations belonging to the specified user with related entities."""
        return (
            Reservation.objects.select_related("user", "car", "car__owner", "parking_lot")
            .prefetch_related("invoices")
            .filter(user=user)
        )

    @staticmethod
    def list_all_reservations() -> QuerySet[Reservation]:
        """Return all reservations with related entities for admin listing."""
        return (
            Reservation.objects.select_related("user", "car", "car__owner", "parking_lot")
            .prefetch_related("invoices")
            .all()
        )

    @staticmethod
    @transaction.atomic
    def create_reservation(user: User, car_id: int, parking_lot_id: int) -> Reservation:
        """Validate ownership and availability invariants and create an active reservation.

        Args:
            user: Authenticated driver creating the reservation.
            car_id: Primary key of the driver's registered car.
            parking_lot_id: Primary key of the target parking lot.
        """
        car = (
            Car.objects.select_for_update()
            .select_related("owner")
            .filter(pk=car_id)
            .first()
        )
        if car is None:
            raise NotFound("Car not found.")
        ensure_car_owner(car, user)

        parking_lot = ParkingLot.objects.select_for_update().filter(pk=parking_lot_id).first()
        if parking_lot is None:
            raise NotFound("Parking lot not found.")

        if not parking_lot.open_status:
            raise DomainConflictError("Parking lot is closed.")

        if Reservation.objects.filter(parking_lot=parking_lot, end_time__isnull=True).exists():
            raise DomainConflictError("Parking lot is currently occupied.")

        if Reservation.objects.filter(car=car, end_time__isnull=True).exists():
            raise DomainConflictError("Car already has an active reservation.")

        return Reservation.objects.create(
            user=user,
            car=car,
            parking_lot=parking_lot,
        )

    @staticmethod
    @transaction.atomic
    def end_reservation(
        reservation: Reservation,
        actor_user: User,
        is_admin: bool = False,
    ) -> tuple[Reservation, Invoice]:
        """End an active reservation and generate its billing invoice.

        Args:
            reservation: Target reservation instance to end.
            actor_user: User performing the action.
            is_admin: Bypass owner check when True.
        """
        if not is_admin and reservation.user_id != actor_user.id:
            raise PermissionDenied("You do not have permission to end this reservation.")

        locked_reservation = Reservation.objects.select_for_update().get(pk=reservation.pk)
        if locked_reservation.end_time is not None:
            raise DomainConflictError("Reservation has already ended.")

        locked_reservation.end_time = timezone.now()
        locked_reservation.save(update_fields=["end_time"])

        invoice = create_invoice_for_reservation(locked_reservation)
        return locked_reservation, invoice

    @staticmethod
    def delete_reservation(reservation: Reservation) -> None:
        """Delete a reservation record."""
        reservation.delete()
