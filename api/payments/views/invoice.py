"""Driver-facing invoice listing and Stripe payment initiation views."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.pagination import paginate_queryset
from payments.serializers import InvoiceWithUserSerializer
from payments.services import (
    create_payment_intent,
    get_invoice_by_id_or_404,
    list_user_invoices,
)

USER_INVOICE_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "invoice_uuid": "invoice_uuid",
    "reservation_id": "reservation_id",
    "charge_amount": "charge_amount",
    "create_date": "create_date",
    "status": "status",
    "description": "description",
}

USER_INVOICE_SEARCH_FIELDS = (
    "id",
    "invoice_uuid",
    "reservation__id",
    "status",
    "description",
)


class UserInvoiceListView(APIView):
    """Paginated list of invoices belonging to the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Return paginated InvoiceWithUser records owned by the current user."""
        result = paginate_queryset(
            queryset=list_user_invoices(request.user),
            request=request,
            serializer_class=InvoiceWithUserSerializer,
            allowed_sort_fields=USER_INVOICE_ALLOWED_SORT_FIELDS,
            default_order_by="id",
            search_fields=USER_INVOICE_SEARCH_FIELDS,
        )
        return Response(result, status=status.HTTP_200_OK)


class PayInvoiceView(APIView):
    """Create a Stripe PaymentIntent for an unpaid invoice owned by the user."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request, invoice_id: int) -> Response:
        """Validate ownership/amount/status and return a Stripe client secret."""
        invoice = get_invoice_by_id_or_404(invoice_id)
        client_secret = create_payment_intent(invoice, request.user)
        return Response(
            {"stripe_client_secret": client_secret},
            status=status.HTTP_200_OK,
        )
