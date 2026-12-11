"""Tests for billing calculation, invoice creation, and invoice serialization."""

import json
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from rest_framework.renderers import JSONRenderer

from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot
from payments.enums import InvoiceStatus
from payments.serializers import InvoiceSerializer
from payments.services import calculate_charge, create_invoice_for_reservation
from pricing.models import PricingSetting
from pricing.services import PricingService
from reservations.models import Reservation


def test_calculate_charge_all_tiers(
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Verify <1h, 1..23h, and >=24h billing tiers with Decimal precision."""
    pricing = PricingSetting.objects.create(
        charge_within_hour=Decimal("5.50"),
        charge_more_than_a_hour=Decimal("15.25"),
        charge_more_than_a_day=Decimal("120.00"),
    )
    start = datetime(2026, 5, 1, 8, 0, 0, tzinfo=UTC)

    under_one_hour = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(minutes=59, seconds=59),
    )
    assert calculate_charge(under_one_hour, pricing) == Decimal("5.50")

    zero_seconds = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start,
    )
    assert calculate_charge(zero_seconds, pricing) == Decimal("5.50")

    negative_duration = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start - timedelta(minutes=10),
    )
    assert calculate_charge(negative_duration, pricing) == Decimal("5.50")

    three_hours_45_min = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(hours=3, minutes=45),
    )
    assert calculate_charge(three_hours_45_min, pricing) == Decimal("45.75")

    twenty_three_hours = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(hours=23, minutes=30),
    )
    assert calculate_charge(twenty_three_hours, pricing) == Decimal("350.75")

    exactly_one_day = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(hours=24),
    )
    assert calculate_charge(exactly_one_day, pricing) == Decimal("120.00")

    thirty_seven_hours = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(hours=37),
    )
    assert calculate_charge(thirty_seven_hours, pricing) == Decimal("240.00")


def test_calculate_charge_requires_end_time(
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Calling calculate_charge on an unended reservation raises ValueError."""
    pricing = PricingService.get_or_create_default()
    active_reservation = Reservation(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=datetime(2026, 5, 1, 8, 0, 0, tzinfo=UTC),
        end_time=None,
    )
    with pytest.raises(ValueError, match="end_time"):
        calculate_charge(active_reservation, pricing)


def test_create_invoice_zero_charge_auto_paid_and_nonzero_unpaid(
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Zero-charge invoices are marked PAID; positive charges are marked UNPAID."""
    PricingService.update_settings(
        charge_within_hour=Decimal("0.00"),
        charge_more_than_a_hour=Decimal("10.00"),
        charge_more_than_a_day=Decimal("100.00"),
    )
    start = datetime(2026, 5, 1, 9, 0, 0, tzinfo=UTC)

    short_res = Reservation.objects.create(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(minutes=25),
    )
    free_invoice = create_invoice_for_reservation(short_res, description="Short grace period")
    assert free_invoice.charge_amount == Decimal("0.00")
    assert free_invoice.status == InvoiceStatus.PAID
    assert free_invoice.description == "Short grace period"

    long_res = Reservation.objects.create(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(hours=2),
    )
    paid_invoice = create_invoice_for_reservation(long_res)
    assert paid_invoice.charge_amount == Decimal("20.00")
    assert paid_invoice.status == InvoiceStatus.UNPAID
    assert paid_invoice.description == ""


def test_invoice_serializer_outputs_numeric_charge_and_string_uuid(
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """InvoiceSerializer serializes charge_amount as a JSON number and invoice_uuid as string."""
    start = datetime(2026, 5, 1, 10, 0, 0, tzinfo=UTC)
    reservation = Reservation.objects.create(
        user=driver_user,
        car=driver_car,
        parking_lot=sample_lot,
        start_time=start,
        end_time=start + timedelta(hours=3),
    )
    invoice = create_invoice_for_reservation(reservation)

    rendered = JSONRenderer().render(InvoiceSerializer(invoice).data)
    payload = json.loads(rendered)
    assert set(payload.keys()) == {
        "id",
        "invoice_uuid",
        "user_id",
        "reservation_id",
        "create_date",
        "charge_amount",
        "status",
        "description",
    }
    assert isinstance(payload["invoice_uuid"], str)
    assert payload["invoice_uuid"] == str(invoice.invoice_uuid)
    assert isinstance(payload["charge_amount"], (int, float))
    assert payload["charge_amount"] == 30.0
    assert payload["status"] == InvoiceStatus.UNPAID
    assert payload["user_id"] == driver_user.id
    assert payload["reservation_id"] == reservation.id
