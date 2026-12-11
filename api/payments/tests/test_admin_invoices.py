"""Tests for admin invoice listing, searching, updating, and mock data seeding."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot
from payments.enums import InvoiceStatus
from payments.models import Invoice
from reservations.models import Reservation


def _create_invoice_for_user(
    user: User,
    car: Car,
    lot: ParkingLot,
    *,
    charge_amount: Decimal = Decimal("40.00"),
    invoice_status: str = InvoiceStatus.UNPAID,
    payment_intent_id: str | None = None,
    description: str = "",
) -> Invoice:
    """Create a reservation and invoice fixture row."""
    start = datetime(2026, 5, 2, 12, 0, 0, tzinfo=UTC)
    reservation = Reservation.objects.create(
        user=user,
        car=car,
        parking_lot=lot,
        start_time=start,
        end_time=start + timedelta(hours=4),
    )
    return Invoice.objects.create(
        user=user,
        reservation=reservation,
        charge_amount=charge_amount,
        status=invoice_status,
        stripe_payment_intent_id=payment_intent_id,
        description=description,
    )


def test_admin_invoice_list_requires_admin_and_supports_search(
    driver_client: APIClient,
    admin_client: APIClient,
    driver_user: User,
    other_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Admin invoice list enforces IsAdminRole and searches across invoice and user fields."""
    forbidden = driver_client.get("/api/v1/admin/payments/invoices/")
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    other_car = Car.objects.create(
        owner=other_user,
        license_plate="ADM-202",
        car_type="Van",
    )
    inv_one = _create_invoice_for_user(
        driver_user,
        driver_car,
        sample_lot,
        payment_intent_id="pi_search_alpha",
        description="Overtime fee",
    )
    inv_two = _create_invoice_for_user(
        other_user,
        other_car,
        sample_lot,
        invoice_status=InvoiceStatus.PAID,
        payment_intent_id="pi_search_beta",
        description="Weekend stay",
    )

    all_resp = admin_client.get("/api/v1/admin/payments/invoices/")
    assert all_resp.status_code == status.HTTP_200_OK
    assert all_resp.json()["total_items"] == 2

    search_terms = [
        str(inv_one.id),
        str(inv_one.invoice_uuid),
        str(inv_one.reservation_id),
        "Overtime",
        "pi_search_alpha",
        driver_user.email,
        driver_user.username,
        driver_user.firstname,
        driver_user.lastname,
    ]
    for term in search_terms:
        resp = admin_client.get("/api/v1/admin/payments/invoices/", {"search": term})
        assert resp.status_code == status.HTTP_200_OK
        ids = [item["invoice"]["id"] for item in resp.json()["data"]]
        assert inv_one.id in ids

    by_status = admin_client.get("/api/v1/admin/payments/invoices/", {"search": "PAID"})
    assert by_status.status_code == status.HTTP_200_OK
    assert {item["invoice"]["id"] for item in by_status.json()["data"]} == {inv_one.id, inv_two.id}

    by_other_email = admin_client.get(
        "/api/v1/admin/payments/invoices/",
        {"search": other_user.email},
    )
    assert by_other_email.status_code == status.HTTP_200_OK
    assert [item["invoice"]["id"] for item in by_other_email.json()["data"]] == [inv_two.id]


def test_admin_invoice_update_modifies_fields_and_validates(
    driver_client: APIClient,
    admin_client: APIClient,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Admin PATCH updates charge_amount, status, and description while guarding access."""
    invoice = _create_invoice_for_user(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("40.00"),
        invoice_status=InvoiceStatus.UNPAID,
        description="Initial",
    )

    forbidden = driver_client.patch(
        f"/api/v1/admin/payments/invoices/{invoice.id}/",
        {"status": InvoiceStatus.CANCELED},
        format="json",
    )
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    not_found = admin_client.patch(
        "/api/v1/admin/payments/invoices/999999/",
        {"status": InvoiceStatus.PAID},
        format="json",
    )
    assert not_found.status_code == status.HTTP_404_NOT_FOUND

    invalid = admin_client.patch(
        f"/api/v1/admin/payments/invoices/{invoice.id}/",
        {"charge_amount": -5, "status": "BOGUS"},
        format="json",
    )
    assert invalid.status_code == status.HTTP_400_BAD_REQUEST

    updated_resp = admin_client.patch(
        f"/api/v1/admin/payments/invoices/{invoice.id}/",
        {
            "charge_amount": 75.25,
            "status": InvoiceStatus.REFUNDED,
            "description": "Adjusted by admin",
        },
        format="json",
    )
    assert updated_resp.status_code == status.HTTP_200_OK
    body = updated_resp.json()
    assert body["id"] == invoice.id
    assert body["charge_amount"] == 75.25
    assert body["status"] == InvoiceStatus.REFUNDED
    assert body["description"] == "Adjusted by admin"

    invoice.refresh_from_db()
    assert invoice.charge_amount == Decimal("75.25")
    assert invoice.status == InvoiceStatus.REFUNDED
    assert invoice.description == "Adjusted by admin"


def test_seed_mock_data_is_idempotent(db) -> None:
    """Running seed_mock_data twice creates demo records once without duplication."""
    call_command("seed_mock_data")
    first_counts = (
        User.objects.count(),
        Car.objects.count(),
        ParkingLot.objects.count(),
        Reservation.objects.count(),
        Invoice.objects.count(),
    )
    assert first_counts == (4, 3, 8, 4, 3)

    call_command("seed_mock_data")
    second_counts = (
        User.objects.count(),
        Car.objects.count(),
        ParkingLot.objects.count(),
        Reservation.objects.count(),
        Invoice.objects.count(),
    )
    assert second_counts == first_counts
