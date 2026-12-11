"""Admin reservation management API views."""

from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.pagination import paginate_queryset
from core.permissions import IsAdminRole
from payments.serializers import InvoiceSerializer
from reservations.serializers import ReservationRecordSerializer
from reservations.services import ReservationService

ADMIN_RESERVATION_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "user_id": "user_id",
    "car_id": "car_id",
    "parking_lot_id": "parking_lot_id",
    "start_time": "start_time",
    "end_time": "end_time",
    "username": "user__username",
    "email": "user__email",
    "license_plate": "car__license_plate",
    "location": "parking_lot__location",
}

ADMIN_RESERVATION_SEARCH_FIELDS = (
    "user__username",
    "user__email",
    "car__license_plate",
    "parking_lot__location",
)


class AdminReservationListView(APIView):
    """Paginated searchable list of all reservations restricted to admins."""

    permission_classes = [IsAdminRole]

    def get(self, request: Request) -> Response:
        """Return paginated reservation records filtered by optional search query."""
        result = paginate_queryset(
            queryset=ReservationService.list_all_reservations(),
            request=request,
            serializer_class=ReservationRecordSerializer,
            allowed_sort_fields=ADMIN_RESERVATION_ALLOWED_SORT_FIELDS,
            default_order_by="id",
            search_fields=ADMIN_RESERVATION_SEARCH_FIELDS,
        )
        return Response(result, status=status.HTTP_200_OK)


class AdminReservationEndView(APIView):
    """Admin endpoint to end any active reservation and generate its invoice."""

    permission_classes = [IsAdminRole]

    def post(self, request: Request, reservation_id: int) -> Response:
        """End the target reservation as an administrator and return the invoice."""
        reservation = ReservationService.get_reservation_by_id_or_404(reservation_id)
        _, invoice = ReservationService.end_reservation(
            reservation=reservation,
            actor_user=request.user,
            is_admin=True,
        )
        return Response(
            {
                "message": "Reservation ended.",
                "invoice": InvoiceSerializer(invoice).data,
            },
            status=status.HTTP_200_OK,
        )


class AdminReservationDetailView(APIView):
    """Admin endpoint to delete a reservation by ID."""

    permission_classes = [IsAdminRole]

    def delete(self, request: Request, reservation_id: int) -> Response:
        """Delete the target reservation record."""
        reservation = ReservationService.get_reservation_by_id_or_404(reservation_id)
        ReservationService.delete_reservation(reservation)
        return Response({"message": "Reservation deleted."}, status=status.HTTP_200_OK)
