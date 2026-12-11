"""Admin car management API views."""

from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.services import get_user_by_id_or_404
from cars.models import Car
from cars.serializers import AdminCarWriteSerializer, CarSerializer
from cars.services import create_car, delete_car, get_car_by_id_or_404, update_car
from core.pagination import paginate_queryset
from core.permissions import IsAdminRole

CAR_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "owner_id": "owner_id",
    "license_plate": "license_plate",
    "car_type": "car_type",
    "created_at": "created_at",
    "email": "owner__email",
    "username": "owner__username",
    "firstname": "owner__firstname",
    "lastname": "owner__lastname",
}

CAR_SEARCH_FIELDS = (
    "license_plate",
    "car_type",
    "owner__email",
    "owner__username",
    "owner__firstname",
    "owner__lastname",
)


class AdminCarListCreateView(APIView):
    """Paginated searchable car list and admin car creation endpoint."""

    permission_classes = [IsAdminRole]

    def get(self, request: Request) -> Response:
        """Return paginated cars filtered by optional search query."""
        result = paginate_queryset(
            queryset=Car.objects.select_related("owner").all(),
            request=request,
            serializer_class=CarSerializer,
            allowed_sort_fields=CAR_ALLOWED_SORT_FIELDS,
            default_order_by="id",
            search_fields=CAR_SEARCH_FIELDS,
        )
        return Response(result, status=status.HTTP_200_OK)

    def post(self, request: Request) -> Response:
        """Create a car assigned to the specified owner_id."""
        serializer = AdminCarWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        owner = get_user_by_id_or_404(serializer.validated_data["owner_id"])
        car = create_car(
            owner=owner,
            license_plate=serializer.validated_data["license_plate"],
            car_type=serializer.validated_data["car_type"],
        )
        return Response(CarSerializer(car).data, status=status.HTTP_201_CREATED)


class AdminCarDetailView(APIView):
    """Admin endpoint to update or delete any car by ID."""

    permission_classes = [IsAdminRole]

    def patch(self, request: Request, car_id: int) -> Response:
        """Update car fields and/or reassign owner."""
        car = get_car_by_id_or_404(car_id)
        serializer = AdminCarWriteSerializer(car, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        owner = None
        if "owner_id" in serializer.validated_data:
            owner = get_user_by_id_or_404(serializer.validated_data["owner_id"])

        updated_car = update_car(car, serializer.validated_data, owner=owner)
        return Response(CarSerializer(updated_car).data, status=status.HTTP_200_OK)

    def delete(self, request: Request, car_id: int) -> Response:
        """Delete a car by ID."""
        car = get_car_by_id_or_404(car_id)
        delete_car(car)
        return Response({"message": "Car deleted."}, status=status.HTTP_200_OK)
