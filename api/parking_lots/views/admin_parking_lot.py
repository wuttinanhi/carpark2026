"""Admin parking lot management API views."""

from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsAdminRole
from parking_lots.serializers import ParkingLotDetailSerializer, ParkingLotWriteSerializer
from parking_lots.services import (
    create_parking_lot,
    delete_parking_lot,
    get_parking_lot_by_id_or_404,
    list_parking_lots,
    update_parking_lot,
)


class AdminParkingLotListCreateView(APIView):
    """List all parking lots with occupancy details or create a new parking lot."""

    permission_classes = [IsAdminRole]

    def get(self, request: Request) -> Response:
        """Return all parking lots including live occupancy details."""
        lots = list_parking_lots()
        return Response(
            ParkingLotDetailSerializer(lots, many=True).data,
            status=status.HTTP_200_OK,
        )

    def post(self, request: Request) -> Response:
        """Create a new parking lot."""
        serializer = ParkingLotWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lot = create_parking_lot(
            location=serializer.validated_data["location"],
            open_status=serializer.validated_data["open_status"],
        )
        return Response(ParkingLotDetailSerializer(lot).data, status=status.HTTP_201_CREATED)


class AdminParkingLotDetailView(APIView):
    """Admin endpoint to update or delete a parking lot by ID."""

    permission_classes = [IsAdminRole]

    def patch(self, request: Request, parking_lot_id: int) -> Response:
        """Update a parking lot's location or open status."""
        lot = get_parking_lot_by_id_or_404(parking_lot_id)
        serializer = ParkingLotWriteSerializer(lot, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated_lot = update_parking_lot(lot, serializer.validated_data)
        return Response(
            ParkingLotDetailSerializer(updated_lot).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request: Request, parking_lot_id: int) -> Response:
        """Delete an unoccupied parking lot."""
        lot = get_parking_lot_by_id_or_404(parking_lot_id)
        delete_parking_lot(lot)
        return Response({"message": "Parking lot deleted."}, status=status.HTTP_200_OK)
