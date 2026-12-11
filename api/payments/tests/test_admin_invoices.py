"""Tests for admin invoice listing, searching, updating, and mock data seeding."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
from unittest.mock import patch

import stripe
from django.core.management import call_command
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from cars.models import Car
from chat.models import ChatHead, ChatMessage
from parking_lots.models import ParkingLot
from payments.enums import InvoiceStatus
from payments.models import Invoice
from pricing.models import PricingSetting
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
        ChatMessage.objects.count(),
        ChatHead.objects.count(),
    )
    assert first_counts == (4, 3, 8, 4, 3, 6, 6)

    call_command("seed_mock_data")
    second_counts = (
        User.objects.count(),
        Car.objects.count(),
        ParkingLot.objects.count(),
        Reservation.objects.count(),
        Invoice.objects.count(),
        ChatMessage.objects.count(),
        ChatHead.objects.count(),
    )
    assert second_counts == first_counts

    pricing = PricingSetting.objects.order_by("id").first()
    assert pricing is not None
    assert pricing.charge_within_hour == Decimal("50.00")
    assert pricing.charge_more_than_a_hour == Decimal("100.00")
    assert pricing.charge_more_than_a_day == Decimal("200.00")


def test_admin_invoice_delete(
    driver_client: APIClient,
    admin_client: APIClient,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Admin can delete invoices by ID; non-admins are forbidden."""
    invoice = _create_invoice_for_user(driver_user, driver_car, sample_lot)

    forbidden = driver_client.delete(f"/api/v1/admin/payments/invoices/{invoice.id}/")
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    missing = admin_client.delete("/api/v1/admin/payments/invoices/999999/")
    assert missing.status_code == status.HTTP_404_NOT_FOUND

    deleted = admin_client.delete(f"/api/v1/admin/payments/invoices/{invoice.id}/")
    assert deleted.status_code == status.HTTP_200_OK
    assert not Invoice.objects.filter(pk=invoice.id).exists()


@override_settings(
    STRIPE_SECRET_KEY="sk_test_real_key_for_unit_test",
    STRIPE_WEBHOOK_SECRET="whsec_unit_test",
)
def test_admin_invoice_payment_link_and_checkout_webhook(
    driver_client: APIClient,
    admin_client: APIClient,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Admin payment-link endpoint creates a Stripe Checkout URL and webhook settles it."""
    unpaid = _create_invoice_for_user(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("50.00"),
        invoice_status=InvoiceStatus.UNPAID,
        description="Parking fee",
    )
    paid = _create_invoice_for_user(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("50.00"),
        invoice_status=InvoiceStatus.PAID,
    )

    forbidden = driver_client.post(
        f"/api/v1/admin/payments/invoices/{unpaid.id}/payment-link/",
        format="json",
    )
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    paid_conflict = admin_client.post(
        f"/api/v1/admin/payments/invoices/{paid.id}/payment-link/",
        format="json",
    )
    assert paid_conflict.status_code == status.HTTP_409_CONFLICT

    session_obj = stripe.StripeObject.construct_from(
        {"id": "cs_test_123", "url": "https://checkout.stripe.com/c/pay/cs_test_123"},
        key="sk_test_real_key_for_unit_test",
    )
    with patch(
        "payments.services.stripe_service.stripe.checkout.Session.create",
        return_value=session_obj,
    ) as mock_create:
        resp = admin_client.post(
            f"/api/v1/admin/payments/invoices/{unpaid.id}/payment-link/",
            {"return_url": "http://localhost:8082/dashboard/payments"},
            format="json",
        )
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json() == {"url": "https://checkout.stripe.com/c/pay/cs_test_123"}
    assert mock_create.call_args.kwargs["mode"] == "payment"
    assert "payment_method_types" not in mock_create.call_args.kwargs
    assert mock_create.call_args.kwargs["metadata"]["invoice_id"] == str(unpaid.id)

    webhook_event = stripe.StripeObject.construct_from(
        {
            "type": "checkout.session.completed",
            "data": {
                "object": {
                    "id": "cs_test_123",
                    "payment_intent": "pi_checkout_123",
                    "metadata": {"invoice_id": str(unpaid.id)},
                }
            },
        },
        key="sk_test_real_key_for_unit_test",
    )
    with patch(
        "payments.services.stripe_service.stripe.Webhook.construct_event",
        return_value=webhook_event,
    ):
        webhook_resp = admin_client.post(
            "/api/v1/payments/stripe/webhook/",
            data="{}",
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="sig_test",
        )
    assert webhook_resp.status_code == status.HTTP_200_OK
    unpaid.refresh_from_db()
    assert unpaid.status == InvoiceStatus.PAID
    assert unpaid.stripe_payment_intent_id == "pi_checkout_123"
