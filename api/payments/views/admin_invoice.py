"""Administrator invoice listing and update views."""

from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.pagination import paginate_queryset
from core.permissions import IsAdminRole
from payments.serializers import (
    AdminInvoiceUpdateSerializer,
    InvoiceSerializer,
    InvoiceWithUserSerializer,
)
from payments.services import (
    admin_delete_invoice,
    admin_update_invoice,
    create_checkout_session_url,
    get_invoice_by_id_or_404,
    list_all_invoices,
)

ADMIN_INVOICE_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "invoice_uuid": "invoice_uuid",
    "user_id": "user_id",
    "reservation_id": "reservation_id",
    "charge_amount": "charge_amount",
    "create_date": "create_date",
    "status": "status",
    "description": "description",
    "stripe_payment_intent_id": "stripe_payment_intent_id",
    "email": "user__email",
    "username": "user__username",
    "firstname": "user__firstname",
    "lastname": "user__lastname",
}

ADMIN_INVOICE_SEARCH_FIELDS = (
    "id",
    "invoice_uuid",
    "reservation__id",
    "status",
    "description",
    "stripe_payment_intent_id",
    "user__email",
    "user__username",
    "user__firstname",
    "user__lastname",
)


class AdminInvoiceListView(APIView):
    """Paginated searchable list of all invoices restricted to admins."""

    permission_classes = [IsAdminRole]

    def get(self, request: Request) -> Response:
        """Return paginated InvoiceWithUser records matching optional search query."""
        result = paginate_queryset(
            queryset=list_all_invoices(),
            request=request,
            serializer_class=InvoiceWithUserSerializer,
            allowed_sort_fields=ADMIN_INVOICE_ALLOWED_SORT_FIELDS,
            default_order_by="id",
            search_fields=ADMIN_INVOICE_SEARCH_FIELDS,
        )
        return Response(result, status=status.HTTP_200_OK)


class AdminInvoiceUpdateView(APIView):
    """Admin endpoint to update or delete an invoice."""

    permission_classes = [IsAdminRole]

    def patch(self, request: Request, invoice_id: int) -> Response:
        """Validate payload and update the target invoice."""
        invoice = get_invoice_by_id_or_404(invoice_id)
        serializer = AdminInvoiceUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated_invoice = admin_update_invoice(invoice, serializer.validated_data)
        return Response(
            InvoiceSerializer(updated_invoice).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request: Request, invoice_id: int) -> Response:
        """Delete the target invoice."""
        invoice = get_invoice_by_id_or_404(invoice_id)
        admin_delete_invoice(invoice)
        return Response({"message": "Invoice deleted."}, status=status.HTTP_200_OK)


class AdminInvoicePaymentLinkView(APIView):
    """Admin endpoint to create a Stripe hosted Checkout payment link for an unpaid invoice."""

    permission_classes = [IsAdminRole]

    def post(self, request: Request, invoice_id: int) -> Response:
        """Return a Stripe Checkout URL for paying the target unpaid invoice."""
        invoice = get_invoice_by_id_or_404(invoice_id)
        raw_return_url = request.data.get("return_url") if isinstance(request.data, dict) else None
        checkout_url = create_checkout_session_url(
            invoice,
            return_url=raw_return_url if isinstance(raw_return_url, str) else None,
        )
        return Response({"url": checkout_url}, status=status.HTTP_200_OK)
