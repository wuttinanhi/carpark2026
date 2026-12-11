"""Tests for Stripe checkout, webhook handling, and unpaid-invoice sync."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal
from unittest.mock import patch

import pytest
import stripe
from django.core.management import call_command
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot
from payments.enums import InvoiceStatus
from payments.models import Invoice
from payments.services import sync_unpaid_invoices
from reservations.models import Reservation


def _make_invoice(
    user: User,
    car: Car,
    lot: ParkingLot,
    *,
    charge_amount: Decimal = Decimal("25.50"),
    invoice_status: str = InvoiceStatus.UNPAID,
    payment_intent_id: str | None = None,
    description: str = "",
) -> Invoice:
    """Create a completed reservation and matching invoice for payment tests."""
    start = datetime(2026, 5, 1, 10, 0, 0, tzinfo=UTC)
    reservation = Reservation.objects.create(
        user=user,
        car=car,
        parking_lot=lot,
        start_time=start,
        end_time=start + timedelta(hours=2),
    )
    return Invoice.objects.create(
        user=user,
        reservation=reservation,
        charge_amount=charge_amount,
        status=invoice_status,
        stripe_payment_intent_id=payment_intent_id,
        description=description,
    )


@override_settings(STRIPE_PUBLISHABLE_KEY="pk_test_configured_key")
def test_get_stripe_public_key_returns_key(api_client: APIClient) -> None:
    """Public key endpoint returns configured publishable key without authentication."""
    response = api_client.get("/api/v1/payments/stripe/public-key/")
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"key": "pk_test_configured_key"}


@override_settings(STRIPE_PUBLISHABLE_KEY="")
def test_get_stripe_public_key_when_unset_returns_400(api_client: APIClient) -> None:
    """Public key endpoint fails clearly when publishable key is blank."""
    response = api_client.get("/api/v1/payments/stripe/public-key/")
    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_list_user_invoices_filters_to_owner(
    api_client: APIClient,
    driver_client: APIClient,
    driver_user: User,
    other_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """User invoice list requires auth and returns only invoices owned by request.user."""
    unauth = api_client.get("/api/v1/payments/invoices/")
    assert unauth.status_code == status.HTTP_401_UNAUTHORIZED

    other_car = Car.objects.create(
        owner=other_user,
        license_plate="OTHER-999",
        car_type="SUV",
    )
    own_invoice = _make_invoice(driver_user, driver_car, sample_lot, description="Driver trip")
    _make_invoice(other_user, other_car, sample_lot, description="Other trip")

    response = driver_client.get("/api/v1/payments/invoices/")
    assert response.status_code == status.HTTP_200_OK
    payload = response.json()
    assert payload["total_items"] == 1
    assert len(payload["data"]) == 1
    row = payload["data"][0]
    assert row["invoice"]["id"] == own_invoice.id
    assert row["invoice"]["charge_amount"] == 25.5
    assert row["user"]["id"] == driver_user.id
    assert "citizen_id" not in row["user"]


@override_settings(STRIPE_SECRET_KEY="sk_test_mock_secret")
def test_pay_invoice_creates_payment_intent_and_persists_id(
    driver_client: APIClient,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Paying an owned UNPAID invoice >= 10 THB creates a Stripe PaymentIntent."""
    invoice = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("25.50"),
    )

    with patch("payments.services.stripe_service.stripe.PaymentIntent.create") as mock_create:
        mock_create.return_value = {
            "id": "pi_test_12345",
            "client_secret": "pi_test_12345_secret_abc",
        }
        response = driver_client.post(f"/api/v1/payments/invoices/{invoice.id}/pay/")

    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {"stripe_client_secret": "pi_test_12345_secret_abc"}

    mock_create.assert_called_once()
    call_kwargs = mock_create.call_args.kwargs
    assert call_kwargs["api_key"] == "sk_test_mock_secret"
    assert call_kwargs["amount"] == 2550
    assert call_kwargs["currency"] == "thb"
    assert call_kwargs["automatic_payment_methods"] == {"enabled": True}
    assert "payment_method_types" not in call_kwargs
    assert call_kwargs["metadata"]["invoice_id"] == str(invoice.id)
    assert call_kwargs["metadata"]["invoice_uuid"] == str(invoice.invoice_uuid)

    invoice.refresh_from_db()
    assert invoice.stripe_payment_intent_id == "pi_test_12345"


@override_settings(STRIPE_SECRET_KEY="sk_test_mock_secret")
def test_pay_invoice_returns_400_json_on_stripe_error(
    driver_client: APIClient,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Stripe API errors during PaymentIntent creation return clean HTTP 400 JSON."""
    invoice = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("25.50"),
    )
    with patch(
        "payments.services.stripe_service.stripe.PaymentIntent.create",
        side_effect=stripe.error.InvalidRequestError("Stripe rejected params", param=None),
    ):
        response = driver_client.post(f"/api/v1/payments/invoices/{invoice.id}/pay/")
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "Stripe rejected params" in str(response.json())


def test_pay_invoice_validation_ownership_and_status_guards(
    driver_client: APIClient,
    other_client: APIClient,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Pay endpoint enforces 404, ownership (403), UNPAID status (409), and >= 10 THB (400)."""
    not_found = driver_client.post("/api/v1/payments/invoices/999999/pay/")
    assert not_found.status_code == status.HTTP_404_NOT_FOUND

    unpaid_invoice = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("20.00"),
    )
    forbidden = other_client.post(f"/api/v1/payments/invoices/{unpaid_invoice.id}/pay/")
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    paid_invoice = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("20.00"),
        invoice_status=InvoiceStatus.PAID,
    )
    conflict = driver_client.post(f"/api/v1/payments/invoices/{paid_invoice.id}/pay/")
    assert conflict.status_code == status.HTTP_409_CONFLICT

    low_invoice = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("9.99"),
    )
    with patch("payments.services.stripe_service.stripe.PaymentIntent.create") as mock_create:
        below_min = driver_client.post(f"/api/v1/payments/invoices/{low_invoice.id}/pay/")
    assert below_min.status_code == status.HTTP_400_BAD_REQUEST
    assert "Minimum charge is 10 THB." in str(below_min.json())
    mock_create.assert_not_called()


@override_settings(STRIPE_WEBHOOK_SECRET="whsec_test_secret")
def test_stripe_webhook_invalid_signature_and_payload_return_400(
    api_client: APIClient,
) -> None:
    """Webhook rejects invalid signatures and malformed payloads with HTTP 400."""
    with patch(
        "payments.services.stripe_service.stripe.Webhook.construct_event",
        side_effect=stripe.error.SignatureVerificationError("Invalid signature", "bad_sig"),
    ):
        bad_sig_resp = api_client.post(
            "/api/v1/payments/stripe/webhook/",
            data=b"{}",
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="bad_sig",
        )
    assert bad_sig_resp.status_code == status.HTTP_400_BAD_REQUEST
    assert "error" in bad_sig_resp.json()

    with patch(
        "payments.services.stripe_service.stripe.Webhook.construct_event",
        side_effect=ValueError("Invalid payload"),
    ):
        bad_payload_resp = api_client.post(
            "/api/v1/payments/stripe/webhook/",
            data=b"not-json",
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="sig_123",
        )
    assert bad_payload_resp.status_code == status.HTTP_400_BAD_REQUEST
    assert bad_payload_resp.json() == {"error": "Invalid payload"}


@override_settings(STRIPE_WEBHOOK_SECRET="whsec_test_secret")
def test_stripe_webhook_marks_invoice_paid_and_is_idempotent(
    api_client: APIClient,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Valid payment_intent.succeeded webhook marks invoice PAID and handles duplicates cleanly."""
    invoice = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        charge_amount=Decimal("50.00"),
        payment_intent_id="pi_webhook_001",
    )
    event = {
        "id": "evt_1",
        "type": "payment_intent.succeeded",
        "data": {"object": {"id": "pi_webhook_001", "status": "succeeded"}},
    }

    with patch(
        "payments.services.stripe_service.stripe.Webhook.construct_event",
        return_value=event,
    ) as mock_construct:
        first_resp = api_client.post(
            "/api/v1/payments/stripe/webhook/",
            data=b'{"id":"evt_1"}',
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="t=123,v1=abc",
        )
        second_resp = api_client.post(
            "/api/v1/payments/stripe/webhook/",
            data=b'{"id":"evt_1"}',
            content_type="application/json",
            HTTP_STRIPE_SIGNATURE="t=123,v1=abc",
        )

    assert first_resp.status_code == status.HTTP_200_OK
    assert first_resp.json() == {"received": True}
    assert second_resp.status_code == status.HTTP_200_OK
    assert second_resp.json() == {"received": True}
    assert mock_construct.call_count == 2

    invoice.refresh_from_db()
    assert invoice.status == InvoiceStatus.PAID


@pytest.mark.parametrize(
    "secret_key",
    ["", "sk_test_replace_me", "NOT_SET", "UPDATE_ME"],
)
def test_sync_unpaid_invoices_skips_when_key_unconfigured(
    secret_key: str,
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """Unpaid-invoice sync exits cleanly without calling Stripe when key is placeholder/blank."""
    _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        payment_intent_id="pi_pending_1",
    )
    with override_settings(STRIPE_SECRET_KEY=secret_key):
        with patch("payments.services.stripe_service.stripe.PaymentIntent.retrieve") as mock_ret:
            updated = sync_unpaid_invoices()
    assert updated == 0
    mock_ret.assert_not_called()


@override_settings(STRIPE_SECRET_KEY="sk_test_live_mock")
def test_sync_unpaid_invoices_command_reconciles_succeeded_intents(
    driver_user: User,
    driver_car: Car,
    sample_lot: ParkingLot,
) -> None:
    """sync_unpaid_invoices marks succeeded PaymentIntents PAID and leaves others UNPAID."""
    succeeded_inv = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        payment_intent_id="pi_sync_succeeded",
    )
    pending_inv = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        payment_intent_id="pi_sync_pending",
    )
    no_intent_inv = _make_invoice(
        driver_user,
        driver_car,
        sample_lot,
        payment_intent_id=None,
    )

    def _fake_retrieve(intent_id: str, api_key: str) -> dict[str, str]:
        assert api_key == "sk_test_live_mock"
        if intent_id == "pi_sync_succeeded":
            return {"id": intent_id, "status": "succeeded"}
        return {"id": intent_id, "status": "requires_payment_method"}

    with patch(
        "payments.services.stripe_service.stripe.PaymentIntent.retrieve",
        side_effect=_fake_retrieve,
    ) as mock_retrieve:
        call_command("sync_unpaid_invoices")

    assert mock_retrieve.call_count == 2
    succeeded_inv.refresh_from_db()
    pending_inv.refresh_from_db()
    no_intent_inv.refresh_from_db()

    assert succeeded_inv.status == InvoiceStatus.PAID
    assert pending_inv.status == InvoiceStatus.UNPAID
    assert no_intent_inv.status == InvoiceStatus.UNPAID
