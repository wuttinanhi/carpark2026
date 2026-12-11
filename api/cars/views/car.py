"""Driver-facing car CRUD and license-plate search API views."""

from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from cars.serializers import CarSerializer, CarWriteSerializer
from cars.services import (
    create_car,
    delete_car,
    ensure_car_owner,
    get_car_by_id_or_404,
    get_car_by_license_plate_or_404,
    list_user_cars,
    update_car,
)


class CarListCreateView(APIView):
    """List the authenticated user's cars or register a new car."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Return all cars owned by the authenticated user."""
        cars = list_user_cars(request.user)
        return Response(CarSerializer(cars, many=True).data, status=status.HTTP_200_OK)

    def post(self, request: Request) -> Response:
        """Register a new car for the authenticated user."""
        serializer = CarWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        car = create_car(
            owner=request.user,
            license_plate=serializer.validated_data["license_plate"],
            car_type=serializer.validated_data["car_type"],
        )
        return Response(CarSerializer(car).data, status=status.HTTP_201_CREATED)


class CarDetailView(APIView):
    """Update or delete an owned car by ID."""

    permission_classes = [IsAuthenticated]

    def patch(self, request: Request, car_id: int) -> Response:
        """Update an owned car's license plate or car type."""
        car = get_car_by_id_or_404(car_id)
        ensure_car_owner(car, request.user)
        serializer = CarWriteSerializer(car, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated_car = update_car(car, serializer.validated_data)
        return Response(CarSerializer(updated_car).data, status=status.HTTP_200_OK)

    def delete(self, request: Request, car_id: int) -> Response:
        """Delete an owned car."""
        car = get_car_by_id_or_404(car_id)
        ensure_car_owner(car, request.user)
        delete_car(car)
        return Response({"message": "Car deleted."}, status=status.HTTP_200_OK)


class CarSearchView(APIView):
    """Look up a car and its shareable owner profile by license plate."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Find a car by exact case-insensitive license_plate query parameter."""
        raw_plate = request.query_params.get("license_plate")
        plate = (raw_plate or "").strip()
        if not plate:
            raise ValidationError(
                {"license_plate": ["license_plate query parameter is required."]}
            )
        car = get_car_by_license_plate_or_404(plate)
        return Response(CarSerializer(car).data, status=status.HTTP_200_OK)
