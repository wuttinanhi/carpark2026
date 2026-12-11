"""Driver-facing parking lot availability view."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from parking_lots.serializers import ParkingLotAvailableSerializer
from parking_lots.services import list_parking_lots


class AvailableParkingLotListView(APIView):
    """List all parking lots with their live availability flag."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Return parking lots with open_status and computed available boolean."""
        lots = list_parking_lots()
        return Response(
            ParkingLotAvailableSerializer(lots, many=True).data,
            status=status.HTTP_200_OK,
        )
