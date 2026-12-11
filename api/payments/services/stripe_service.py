"""Stripe PaymentIntent, webhook verification, and unpaid-invoice reconciliation services."""

import logging
from decimal import Decimal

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


def _is_unconfigured_secret_key(secret_key: str) -> bool:
    """Return True when the Stripe secret key is blank or a template placeholder."""
    stripped = secret_key.strip()
    return not stripped or stripped.startswith(PLACEHOLDER_SECRET_PREFIXES)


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

    amount_satang = int(locked_invoice.charge_amount * THB_SUBUNIT_MULTIPLIER)
    intent = stripe.PaymentIntent.create(
        api_key=settings.STRIPE_SECRET_KEY,
        amount=amount_satang,
        currency="thb",
        payment_method_types=["card"],
        metadata={
            "invoice_id": str(locked_invoice.id),
            "invoice_uuid": str(locked_invoice.invoice_uuid),
            "user_id": str(locked_invoice.user_id),
            "reservation_id": str(locked_invoice.reservation_id),
            "charge_amount": str(locked_invoice.charge_amount),
            "create_date": locked_invoice.create_date.isoformat(),
        },
    )

    locked_invoice.stripe_payment_intent_id = intent["id"]
    locked_invoice.save(update_fields=["stripe_payment_intent_id"])
    invoice.stripe_payment_intent_id = locked_invoice.stripe_payment_intent_id

    return str(intent["client_secret"])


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

    if event["type"] == "payment_intent.succeeded":
        payment_intent = event["data"]["object"]
        payment_intent_id = payment_intent.get("id")
        if payment_intent_id:
            with transaction.atomic():
                invoice = (
                    Invoice.objects.select_for_update()
                    .filter(stripe_payment_intent_id=payment_intent_id)
                    .first()
                )
                if invoice is not None and invoice.status == InvoiceStatus.UNPAID:
                    invoice.status = InvoiceStatus.PAID
                    invoice.save(update_fields=["status"])
                    logger.info(
                        "Marked invoice %s PAID from webhook for PaymentIntent %s.",
                        invoice.id,
                        payment_intent_id,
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

        if intent.get("status") == "succeeded":
            with transaction.atomic():
                locked_invoice = Invoice.objects.select_for_update().get(pk=invoice.pk)
                if locked_invoice.status == InvoiceStatus.UNPAID:
                    locked_invoice.status = InvoiceStatus.PAID
                    locked_invoice.save(update_fields=["status"])
                    updated_count += 1

    return updated_count
