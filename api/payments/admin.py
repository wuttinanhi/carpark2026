"""Django admin registration for Invoice model."""

from django.contrib import admin

from payments.models import Invoice


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    """Admin list configuration for billing invoices."""

    list_display = (
        "id",
        "invoice_uuid",
        "user",
        "reservation",
        "charge_amount",
        "status",
        "create_date",
    )
    list_filter = ("status",)
    search_fields = ("invoice_uuid", "user__email", "user__username", "stripe_payment_intent_id")
    ordering = ("id",)
