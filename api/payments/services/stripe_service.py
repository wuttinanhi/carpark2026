"""Stripe PaymentIntent, webhook verification, and unpaid-invoice reconciliation services."""

import logging
from decimal import Decimal
from typing import Any

import stripe
from django.conf import settings
from django.db import transaction
from rest_framework.exceptions import PermissionDenied, ValidationError

from accounts.models import User
from core.exceptions import DomainConflictError
from payments.enums import InvoiceStatus
from payments.models import Invoice

logger = logging.getLogger(__name__)

MINIMUM_CHARGE_THB = Decimal("10.00")
THB_SUBUNIT_MULTIPLIER = 100
PLACEHOLDER_SECRET_PREFIXES = ("sk_test_replace", "NOT_SET", "UPDATE_ME")
DEFAULT_CHECKOUT_RETURN_URL = "http://localhost:8082/dashboard/payments"


def _is_unconfigured_secret_key(secret_key: str) -> bool:
    """Return True when the Stripe secret key is blank or a template placeholder."""
    stripped = secret_key.strip()
    return not stripped or stripped.startswith(PLACEHOLDER_SECRET_PREFIXES)


def _stripe_field(obj: Any, key: str, default: Any = None) -> Any:
    """Read a field from either a stripe-python v15+ StripeObject or a plain dict."""
    if obj is None:
        return default
    if isinstance(obj, dict):
        return obj.get(key, default)
    try:
        value = obj[key]
    except (KeyError, TypeError):
        return default
    return default if value is None else value


def _normalize_return_url(raw_url: str | None) -> str:
    """Validate an optional HTTP(S) return URL or fall back to the default payments URL."""
    candidate = (raw_url or "").strip()
    if candidate.startswith(("http://", "https://")):
        return candidate
    return DEFAULT_CHECKOUT_RETURN_URL


def _build_invoice_metadata(invoice: Invoice) -> dict[str, str]:
    """Build standard Stripe metadata attached to PaymentIntents and Checkout Sessions."""
    return {
        "invoice_id": str(invoice.id),
        "invoice_uuid": str(invoice.invoice_uuid),
        "user_id": str(invoice.user_id),
        "reservation_id": str(invoice.reservation_id),
        "charge_amount": str(invoice.charge_amount),
        "create_date": invoice.create_date.isoformat(),
    }


def _mark_invoice_paid_from_stripe(
    *,
    payment_intent_id: str | None,
    invoice_id_raw: str | None,
) -> None:
    """Idempotently mark a matching unpaid invoice PAID from a Stripe webhook event."""
    with transaction.atomic():
        invoice = None
        if payment_intent_id:
            invoice = (
                Invoice.objects.select_for_update()
                .filter(stripe_payment_intent_id=payment_intent_id)
                .first()
            )
        if invoice is None and invoice_id_raw and str(invoice_id_raw).isdigit():
            invoice = (
                Invoice.objects.select_for_update()
                .filter(pk=int(invoice_id_raw))
                .first()
            )
        if invoice is None or invoice.status != InvoiceStatus.UNPAID:
            return

        updated_fields = ["status"]
        invoice.status = InvoiceStatus.PAID
        if payment_intent_id and invoice.stripe_payment_intent_id != payment_intent_id:
            invoice.stripe_payment_intent_id = payment_intent_id
            updated_fields.append("stripe_payment_intent_id")
        invoice.save(update_fields=updated_fields)
        logger.info(
            "Marked invoice %s PAID from webhook (payment_intent=%s).",
            invoice.id,
            payment_intent_id,
        )


def get_public_key() -> str:
    """Return the configured Stripe publishable key or raise ValidationError if unset."""
    publishable_key = (getattr(settings, "STRIPE_PUBLISHABLE_KEY", "") or "").strip()
    if not publishable_key:
        raise ValidationError("Stripe publishable key is not configured.")
    return publishable_key


@transaction.atomic
def create_payment_intent(invoice: Invoice, user: User) -> str:
    """Create a Stripe PaymentIntent for an unpaid invoice and return its client secret.

    Args:
        invoice: Target Invoice record to pay.
        user: Authenticated user initiating payment; must own the invoice.
    """
    if invoice.user_id != user.id:
        raise PermissionDenied("You do not have permission to pay this invoice.")

    locked_invoice = Invoice.objects.select_for_update().get(pk=invoice.pk)
    if locked_invoice.status != InvoiceStatus.UNPAID:
        raise DomainConflictError("Only unpaid invoices can be paid.")

    if locked_invoice.charge_amount < MINIMUM_CHARGE_THB:
        raise ValidationError("Minimum charge is 10 THB.")

    secret_key = getattr(settings, "STRIPE_SECRET_KEY", "") or ""
    if _is_unconfigured_secret_key(secret_key):
        raise ValidationError("Stripe secret key is not configured.")

    amount_satang = int(locked_invoice.charge_amount * THB_SUBUNIT_MULTIPLIER)
    try:
        intent = stripe.PaymentIntent.create(
            api_key=secret_key,
            amount=amount_satang,
            currency="thb",
            automatic_payment_methods={"enabled": True},
            metadata=_build_invoice_metadata(locked_invoice),
        )
    except stripe.error.StripeError as exc:
        logger.warning("Stripe PaymentIntent creation failed for invoice %s: %s", invoice.id, exc)
        raise ValidationError(getattr(exc, "user_message", None) or str(exc)) from exc

    locked_invoice.stripe_payment_intent_id = intent["id"]
    locked_invoice.save(update_fields=["stripe_payment_intent_id"])
    invoice.stripe_payment_intent_id = locked_invoice.stripe_payment_intent_id

    return str(intent["client_secret"])


@transaction.atomic
def create_checkout_session_url(invoice: Invoice, return_url: str | None = None) -> str:
    """Create a Stripe hosted Checkout Session URL for paying an unpaid invoice in a browser.

    Args:
        invoice: Target Invoice record to generate a payment link for.
        return_url: Optional HTTP(S) URL Stripe redirects to on success or cancel.
    """
    secret_key = getattr(settings, "STRIPE_SECRET_KEY", "") or ""
    if _is_unconfigured_secret_key(secret_key):
        raise ValidationError("Stripe secret key is not configured.")

    locked_invoice = Invoice.objects.select_for_update().get(pk=invoice.pk)
    if locked_invoice.status != InvoiceStatus.UNPAID:
        raise DomainConflictError("Only unpaid invoices can generate a payment link.")

    if locked_invoice.charge_amount < MINIMUM_CHARGE_THB:
        raise ValidationError("Minimum charge is 10 THB.")

    amount_satang = int(locked_invoice.charge_amount * THB_SUBUNIT_MULTIPLIER)
    metadata = _build_invoice_metadata(locked_invoice)
    safe_return_url = _normalize_return_url(return_url)
    description = locked_invoice.description or f"Reservation #{locked_invoice.reservation_id}"

    try:
        session = stripe.checkout.Session.create(
            api_key=secret_key,
            mode="payment",
            line_items=[
                {
                    "price_data": {
                        "currency": "thb",
                        "unit_amount": amount_satang,
                        "product_data": {
                            "name": f"Parking Invoice #{locked_invoice.id}",
                            "description": description,
                        },
                    },
                    "quantity": 1,
                }
            ],
            metadata=metadata,
            payment_intent_data={"metadata": metadata},
            success_url=safe_return_url,
            cancel_url=safe_return_url,
        )
    except stripe.error.StripeError as exc:
        logger.warning(
            "Stripe Checkout Session creation failed for invoice %s: %s",
            invoice.id,
            exc,
        )
        raise ValidationError(getattr(exc, "user_message", None) or str(exc)) from exc

    checkout_url = _stripe_field(session, "url")
    if not checkout_url:
        raise ValidationError("Stripe did not return a checkout URL.")

    return str(checkout_url)


def handle_webhook(payload_bytes: bytes, sig_header: str | None) -> dict[str, bool]:
    """Verify a Stripe webhook event and idempotently mark matching unpaid invoices PAID.

    Args:
        payload_bytes: Raw request body bytes from Stripe.
        sig_header: Value of the Stripe-Signature request header.
    """
    event = stripe.Webhook.construct_event(
        payload_bytes,
        sig_header,
        settings.STRIPE_WEBHOOK_SECRET,
    )

    event_type = _stripe_field(event, "type")
    event_data = _stripe_field(event, "data")
    event_object = _stripe_field(event_data, "object")
    metadata = _stripe_field(event_object, "metadata")

    if event_type == "payment_intent.succeeded":
        _mark_invoice_paid_from_stripe(
            payment_intent_id=_stripe_field(event_object, "id"),
            invoice_id_raw=_stripe_field(metadata, "invoice_id"),
        )
    elif event_type == "checkout.session.completed":
        _mark_invoice_paid_from_stripe(
            payment_intent_id=_stripe_field(event_object, "payment_intent"),
            invoice_id_raw=_stripe_field(metadata, "invoice_id"),
        )

    return {"received": True}


def sync_unpaid_invoices() -> int:
    """Poll Stripe for unpaid invoices with a PaymentIntent and mark succeeded ones PAID."""
    secret_key = getattr(settings, "STRIPE_SECRET_KEY", "") or ""
    if _is_unconfigured_secret_key(secret_key):
        logger.info("Skipping unpaid invoice sync: STRIPE_SECRET_KEY is not configured.")
        return 0

    unpaid_invoices = (
        Invoice.objects.filter(status=InvoiceStatus.UNPAID)
        .exclude(stripe_payment_intent_id__isnull=True)
        .exclude(stripe_payment_intent_id="")
    )

    updated_count = 0
    for invoice in unpaid_invoices:
        try:
            intent = stripe.PaymentIntent.retrieve(
                invoice.stripe_payment_intent_id,
                api_key=secret_key,
            )
        except stripe.error.StripeError as exc:
            logger.warning(
                "Failed to retrieve PaymentIntent %s for invoice %s: %s",
                invoice.stripe_payment_intent_id,
                invoice.id,
                exc,
            )
            continue

        if _stripe_field(intent, "status") == "succeeded":
            with transaction.atomic():
                locked_invoice = Invoice.objects.select_for_update().get(pk=invoice.pk)
                if locked_invoice.status == InvoiceStatus.UNPAID:
                    locked_invoice.status = InvoiceStatus.PAID
                    locked_invoice.save(update_fields=["status"])
                    updated_count += 1

    return updated_count
