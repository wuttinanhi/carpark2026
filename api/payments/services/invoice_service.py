"""Invoice query and administrative update services."""

from typing import Any

from django.db.models import QuerySet
from rest_framework.exceptions import NotFound

from accounts.models import User
from payments.models import Invoice


def get_invoice_by_id_or_404(invoice_id: int) -> Invoice:
    """Fetch an invoice with related user and reservation or raise NotFound.

    Args:
        invoice_id: Primary key of the target invoice.
    """
    invoice = (
        Invoice.objects.select_related("user", "reservation")
        .filter(pk=invoice_id)
        .first()
    )
    if invoice is None:
        raise NotFound("Invoice not found.")
    return invoice


def list_user_invoices(user: User) -> QuerySet[Invoice]:
    """Return invoices owned by the given user with related user details.

    Args:
        user: Authenticated user whose invoices should be queried.
    """
    return Invoice.objects.select_related("user", "reservation").filter(user=user)


def list_all_invoices() -> QuerySet[Invoice]:
    """Return all invoices with related user details for administrative listing."""
    return Invoice.objects.select_related("user", "reservation").all()


def admin_update_invoice(invoice: Invoice, validated_data: dict[str, Any]) -> Invoice:
    """Update editable invoice fields and persist changes.

    Args:
        invoice: Target Invoice instance to update.
        validated_data: Dictionary containing any of charge_amount, status, description.
    """
    editable_fields = ("charge_amount", "status", "description")
    updated_fields: list[str] = []

    for field in editable_fields:
        if field in validated_data:
            setattr(invoice, field, validated_data[field])
            updated_fields.append(field)

    if updated_fields:
        invoice.save(update_fields=updated_fields)

    return invoice


def admin_delete_invoice(invoice: Invoice) -> None:
    """Delete an invoice record."""
    invoice.delete()
