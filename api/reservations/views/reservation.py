"""Driver-facing reservation list, creation, and completion API views."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.pagination import paginate_queryset
from payments.serializers import InvoiceSerializer
from reservations.serializers import (
    ReservationCreateSerializer,
    ReservationRecordSerializer,
    ReservationSerializer,
)
from reservations.services import ReservationService

USER_RESERVATION_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "start_time": "start_time",
    "end_time": "end_time",
    "license_plate": "car__license_plate",
    "location": "parking_lot__location",
}

USER_RESERVATION_SEARCH_FIELDS = (
    "car__license_plate",
    "parking_lot__location",
)


class ReservationListCreateView(APIView):
    """List the authenticated user's reservations or create a new reservation."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Return paginated reservations belonging to the authenticated user."""
        result = paginate_queryset(
            queryset=ReservationService.list_user_reservations(request.user),
            request=request,
            serializer_class=ReservationRecordSerializer,
            allowed_sort_fields=USER_RESERVATION_ALLOWED_SORT_FIELDS,
            default_order_by="id",
            search_fields=USER_RESERVATION_SEARCH_FIELDS,
        )
        return Response(result, status=status.HTTP_200_OK)

    def post(self, request: Request) -> Response:
        """Create a new active reservation for an owned car and available parking lot."""
        serializer = ReservationCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reservation = ReservationService.create_reservation(
            user=request.user,
            car_id=serializer.validated_data["car_id"],
            parking_lot_id=serializer.validated_data["parking_lot_id"],
        )
        return Response(
            {
                "message": "Reservation created.",
                "reservation": ReservationSerializer(reservation).data,
            },
            status=status.HTTP_201_CREATED,
        )


class ReservationEndView(APIView):
    """End an active reservation owned by the authenticated user and generate an invoice."""

    permission_classes = [IsAuthenticated]

    def post(self, request: Request, reservation_id: int) -> Response:
        """End the specified reservation and return the generated invoice."""
        reservation = ReservationService.get_reservation_by_id_or_404(reservation_id)
        _, invoice = ReservationService.end_reservation(
            reservation=reservation,
            actor_user=request.user,
            is_admin=False,
        )
        return Response(
            {
                "message": "Reservation ended.",
                "invoice": InvoiceSerializer(invoice).data,
            },
            status=status.HTTP_200_OK,
        )
