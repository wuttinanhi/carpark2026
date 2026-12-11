"""Billing calculation and invoice creation services."""

from decimal import ROUND_HALF_UP, Decimal
from typing import TYPE_CHECKING

from payments.enums import InvoiceStatus
from payments.models import Invoice
from pricing.models import PricingSetting
from pricing.services import PricingService

if TYPE_CHECKING:
    from reservations.models import Reservation

SECONDS_PER_HOUR = 3600
HOURS_PER_DAY = 24
DECIMAL_PLACES = Decimal("0.01")


def calculate_charge(reservation: "Reservation", pricing: PricingSetting) -> Decimal:
    """Calculate the parking fee in THB for a completed reservation.

    Args:
        reservation: Reservation instance with start_time and end_time set.
        pricing: Active PricingSetting defining hourly and daily rates.

    Example:
        >>> amount = calculate_charge(reservation, pricing)
    """
    if reservation.end_time is None:
        raise ValueError("Reservation end_time must be set before calculating charge.")

    total_seconds = max(0.0, (reservation.end_time - reservation.start_time).total_seconds())
    hours = int(total_seconds // SECONDS_PER_HOUR)

    if hours < 1:
        raw_amount = Decimal(pricing.charge_within_hour)
    elif hours < HOURS_PER_DAY:
        raw_amount = Decimal(pricing.charge_more_than_a_hour) * Decimal(hours)
    else:
        days = max(1, round(hours / HOURS_PER_DAY))
        raw_amount = Decimal(pricing.charge_more_than_a_day) * Decimal(days)

    return max(Decimal("0.00"), raw_amount).quantize(DECIMAL_PLACES, rounding=ROUND_HALF_UP)


def create_invoice_for_reservation(
    reservation: "Reservation",
    description: str = "",
) -> Invoice:
    """Compute parking charges and persist a new Invoice for the ended reservation.

    Args:
        reservation: Ended reservation to bill.
        description: Optional human-readable invoice description.
    """
    pricing = PricingService.get_or_create_default()
    charge_amount = calculate_charge(reservation, pricing)
    invoice_status = (
        InvoiceStatus.PAID if charge_amount <= Decimal("0.00") else InvoiceStatus.UNPAID
    )

    return Invoice.objects.create(
        user=reservation.user,
        reservation=reservation,
        charge_amount=charge_amount,
        status=invoice_status,
        description=description,
    )
