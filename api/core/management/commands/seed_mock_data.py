"""Idempotent management command to seed demo users, cars, lots, reservations, and invoices."""

from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError, CommandParser
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from accounts.enums import UserRole
from accounts.models import User
from cars.models import Car
from chat.models import ChatMessage
from chat.services import send_message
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
MOCK_CHARGE_WITHIN_HOUR = Decimal("50.00")
MOCK_CHARGE_MORE_THAN_A_HOUR = Decimal("100.00")
MOCK_CHARGE_MORE_THAN_A_DAY = Decimal("200.00")


def _ensure_admin_user() -> User:
    """Create or return the default mock admin user for admin@example.com."""
    existing = User.objects.filter(email="admin@example.com").first()
    if existing is not None:
        return existing
    return User.objects.create_superuser(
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


def _seed_chats(admin_user: User, users_by_email: dict[str, User]) -> int:
    """Create small sample conversations between admin and demo drivers idempotently."""
    adam = users_by_email["adam@example.com"]
    bobbie = users_by_email["bobbie@example.com"]
    charlie = users_by_email["charlie@example.com"]

    conversations: tuple[tuple[User, User, tuple[tuple[User, User, str], ...]], ...] = (
        (
            adam,
            admin_user,
            (
                (adam, admin_user, "Hi admin, is Building 1 Floor 1 Lot 1 open today?"),
                (admin_user, adam, "Yes, Floor 1 Lot 1 is open and ready for your reservation."),
            ),
        ),
        (
            bobbie,
            admin_user,
            (
                (bobbie, admin_user, "Hello, how can I pay my parking invoice?"),
                (admin_user, bobbie, "Open the Invoices tab in the app and tap Pay with Stripe."),
            ),
        ),
        (
            adam,
            charlie,
            (
                (adam, charlie, "Hey Charlie, I think our cars are parked next to each other."),
                (charlie, adam, "Thanks for the heads up, I will move mine in 5 minutes."),
            ),
        ),
    )

    created_count = 0
    for user_a, user_b, messages in conversations:
        already_seeded = ChatMessage.objects.filter(
            Q(from_user=user_a, to_user=user_b) | Q(from_user=user_b, to_user=user_a)
        ).exists()
        if already_seeded:
            continue
        for sender, recipient, body in messages:
            send_message(sender, recipient.id, body)
            created_count += 1
    return created_count


class Command(BaseCommand):
    """Seed representative development and demo records idempotently."""

    help = "Idempotently seed mock users, cars, parking lots, reservations, invoices, and chats."

    def add_arguments(self, parser: CommandParser) -> None:
        """Register optional pricing rate flags for mock seeding."""
        parser.add_argument(
            "--charge-within-hour",
            type=Decimal,
            default=MOCK_CHARGE_WITHIN_HOUR,
            help="Flat THB rate charged for stays under one hour (default: 50.00).",
        )
        parser.add_argument(
            "--charge-more-than-a-hour",
            type=Decimal,
            default=MOCK_CHARGE_MORE_THAN_A_HOUR,
            help="Hourly THB rate for stays from 1 to 23 hours (default: 100.00).",
        )
        parser.add_argument(
            "--charge-more-than-a-day",
            type=Decimal,
            default=MOCK_CHARGE_MORE_THAN_A_DAY,
            help="Daily THB rate for stays of 24 hours or more (default: 200.00).",
        )

    @transaction.atomic
    def handle(self, *args, **options) -> None:
        """Populate pricing, lots, users, cars, reservations, invoices, and chats."""
        charge_within_hour: Decimal = options["charge_within_hour"]
        charge_more_than_a_hour: Decimal = options["charge_more_than_a_hour"]
        charge_more_than_a_day: Decimal = options["charge_more_than_a_day"]
        if (
            charge_within_hour < Decimal("0.00")
            or charge_more_than_a_hour < Decimal("0.00")
            or charge_more_than_a_day < Decimal("0.00")
        ):
            raise CommandError("Mock pricing rates must be non-negative.")

        PricingService.update_settings(
            charge_within_hour=charge_within_hour,
            charge_more_than_a_hour=charge_more_than_a_hour,
            charge_more_than_a_day=charge_more_than_a_day,
        )
        lots = _seed_parking_lots()
        admin_user = _ensure_admin_user()
        users_by_email = _seed_demo_users()
        adam = users_by_email["adam@example.com"]
        cars = _seed_cars(adam)
        reservations_created = _seed_reservations_and_invoices(adam, cars[0], lots[0])
        chats_created = _seed_chats(admin_user, users_by_email)

        self.stdout.write(
            self.style.SUCCESS(
                "Mock data ready "
                f"(lots={len(lots)}, users={len(users_by_email)}, "
                f"cars={len(cars)}, new_reservations={reservations_created}, "
                f"new_chats={chats_created}, "
                f"pricing={charge_within_hour}/{charge_more_than_a_hour}/{charge_more_than_a_day})."
            )
        )
