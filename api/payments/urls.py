"""URL routes for payment, invoice, and Stripe webhook endpoints."""

from django.urls import path

from payments.views import (
    AdminInvoiceListView,
    AdminInvoicePaymentLinkView,
    AdminInvoiceUpdateView,
    PayInvoiceView,
    StripePublicKeyView,
    StripeWebhookView,
    UserInvoiceListView,
)

urlpatterns = [
    path(
        "payments/stripe/public-key/",
        StripePublicKeyView.as_view(),
        name="stripe-public-key",
    ),
    path(
        "payments/stripe/webhook/",
        StripeWebhookView.as_view(),
        name="stripe-webhook",
    ),
    path(
        "payments/invoices/",
        UserInvoiceListView.as_view(),
        name="user-invoice-list",
    ),
    path(
        "payments/invoices/<int:invoice_id>/pay/",
        PayInvoiceView.as_view(),
        name="pay-invoice",
    ),
    path(
        "admin/payments/invoices/",
        AdminInvoiceListView.as_view(),
        name="admin-invoice-list",
    ),
    path(
        "admin/payments/invoices/<int:invoice_id>/",
        AdminInvoiceUpdateView.as_view(),
        name="admin-invoice-update",
    ),
    path(
        "admin/payments/invoices/<int:invoice_id>/payment-link/",
        AdminInvoicePaymentLinkView.as_view(),
        name="admin-invoice-payment-link",
    ),
]
