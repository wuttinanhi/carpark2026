"""Idempotent management command to seed demo users, cars, lots, reservations, and invoices."""

from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.enums import UserRole
from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot
from payments.services import create_invoice_for_reservation
from pricing.services import PricingService
from reservations.models import Reservation

DEMO_USERS = (
    {
        "email": "adam@example.com",
        "password": "adam-password",
        "username": "adam",
        "firstname": "Adam",
        "lastname": "Carparker",
        "phone_number": "2222222222",
        "citizen_id": "2222222222222",
        "role": UserRole.USER,
    },
    {
        "email": "bobbie@example.com",
        "password": "bobbie-password",
        "username": "bobbie",
        "firstname": "Bobbie",
        "lastname": "Carparker",
        "phone_number": "3333333333",
        "citizen_id": "3333333333333",
        "role": UserRole.USER,
    },
    {
        "email": "charlie@example.com",
        "password": "charlie-password",
        "username": "charlie",
        "firstname": "Charlie",
        "lastname": "Carparker",
        "phone_number": "4444444444",
        "citizen_id": "4444444444444",
        "role": UserRole.USER,
    },
)

DEMO_CARS = (
    ("A-11111", "Tesla Car"),
    ("A-22222", "Starship Rocket"),
    ("A-33333", "Falcon Nine Rocket"),
)


def _ensure_admin_user() -> None:
    """Create the default mock admin user if no admin@example.com record exists."""
    if User.objects.filter(email="admin@example.com").exists():
        return
    User.objects.create_superuser(
        email="admin@example.com",
        password="admin-password",
        username="admin",
        firstname="Admin",
        lastname="Root",
        phone_number="1111111111",
        citizen_id="1111111111111",
    )


def _seed_parking_lots() -> list[ParkingLot]:
    """Create default Building 1 Floor 1-2 Lot 1-4 parking lots idempotently."""
    lots: list[ParkingLot] = []
    for floor in range(1, 3):
        for lot_number in range(1, 5):
            location = f"Building 1 Floor {floor} Lot {lot_number}"
            lot, _ = ParkingLot.objects.get_or_create(
                location=location,
                defaults={"open_status": True},
            )
            lots.append(lot)
    return lots


def _seed_demo_users() -> dict[str, User]:
    """Create demo driver users idempotently and return them keyed by email."""
    users_by_email: dict[str, User] = {}
    for spec in DEMO_USERS:
        user = User.objects.filter(email=spec["email"]).first()
        if user is None:
            user = User.objects.create_user(
                email=spec["email"],
                password=spec["password"],
                username=spec["username"],
                firstname=spec["firstname"],
                lastname=spec["lastname"],
                phone_number=spec["phone_number"],
                citizen_id=spec["citizen_id"],
                role=spec["role"],
            )
        users_by_email[spec["email"]] = user
    return users_by_email


def _seed_cars(owner: User) -> list[Car]:
    """Create demo vehicles for the given owner idempotently."""
    cars: list[Car] = []
    for license_plate, car_type in DEMO_CARS:
        car, _ = Car.objects.get_or_create(
            license_plate=license_plate,
            defaults={"owner": owner, "car_type": car_type},
        )
        cars.append(car)
    return cars


def _seed_reservations_and_invoices(user: User, car: Car, parking_lot: ParkingLot) -> int:
    """Create 3 completed reservations with invoices and 1 active reservation if none exist."""
    if Reservation.objects.filter(user=user).exists():
        return 0

    base_start = timezone.now().replace(hour=0, minute=0, second=0, microsecond=0)
    created_count = 0

    for idx in range(1, 5):
        is_completed = idx < 4
        end_time = base_start + timedelta(hours=idx) if is_completed else None
        reservation = Reservation.objects.create(
            user=user,
            car=car,
            parking_lot=parking_lot,
            start_time=base_start,
            end_time=end_time,
        )
        created_count += 1
        if is_completed:
            create_invoice_for_reservation(
                reservation,
                description=f"Mock parking invoice #{idx}",
            )

    return created_count


class Command(BaseCommand):
    """Seed representative development and demo records idempotently."""

    help = "Idempotently seed mock users, cars, parking lots, reservations, and invoices."

    @transaction.atomic
    def handle(self, *args, **options) -> None:
        """Populate default pricing, parking lots, users, cars, reservations, and invoices."""
        PricingService.get_or_create_default()
        lots = _seed_parking_lots()
        _ensure_admin_user()
        users_by_email = _seed_demo_users()
        adam = users_by_email["adam@example.com"]
        cars = _seed_cars(adam)
        reservations_created = _seed_reservations_and_invoices(adam, cars[0], lots[0])

        self.stdout.write(
            self.style.SUCCESS(
                "Mock data ready "
                f"(lots={len(lots)}, users={len(users_by_email)}, "
                f"cars={len(cars)}, new_reservations={reservations_created})."
            )
        )
