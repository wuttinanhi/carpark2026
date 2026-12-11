"""Car lookup, ownership enforcement, and persistence services."""

from typing import Any

from django.db.models import QuerySet
from rest_framework.exceptions import NotFound, PermissionDenied

from accounts.models import User
from cars.models import Car


def get_car_by_id_or_404(car_id: int) -> Car:
    """Fetch a car with its owner by primary key or raise NotFound."""
    car = Car.objects.select_related("owner").filter(pk=car_id).first()
    if car is None:
        raise NotFound("Car not found.")
    return car


def get_car_by_license_plate_or_404(license_plate: str) -> Car:
    """Fetch a car with its owner by case-insensitive license plate or raise NotFound."""
    car = (
        Car.objects.select_related("owner")
        .filter(license_plate__iexact=license_plate.strip())
        .first()
    )
    if car is None:
        raise NotFound("Car not found.")
    return car


def list_user_cars(user: User) -> QuerySet[Car]:
    """Return cars owned by the given user ordered by ID."""
    return Car.objects.select_related("owner").filter(owner=user).order_by("id")


def ensure_car_owner(car: Car, user: User) -> None:
    """Raise PermissionDenied if the given user does not own the car."""
    if car.owner_id != user.id:
        raise PermissionDenied("You do not have permission to access this car.")


def create_car(owner: User, license_plate: str, car_type: str) -> Car:
    """Create and return a new car owned by the specified user."""
    car = Car.objects.create(
        owner=owner,
        license_plate=license_plate,
        car_type=car_type,
    )
    return get_car_by_id_or_404(car.id)


def update_car(
    car: Car,
    validated_data: dict[str, Any],
    owner: User | None = None,
) -> Car:
    """Apply validated field updates and optional owner reassignment to a car."""
    updated_fields: list[str] = []

    if owner is not None and owner.id != car.owner_id:
        car.owner = owner
        updated_fields.append("owner")

    for field in ("license_plate", "car_type"):
        if field in validated_data:
            setattr(car, field, validated_data[field])
            updated_fields.append(field)

    if updated_fields:
        car.save(update_fields=updated_fields)

    return get_car_by_id_or_404(car.id)


def delete_car(car: Car) -> None:
    """Delete the given car record."""
    car.delete()
