"""Public and admin pricing settings API views."""

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsAdminRole
from pricing.serializers import PricingSettingSerializer
from pricing.services import PricingService


class PricingSettingView(APIView):
    """Public endpoint returning current parking fee configuration."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        """Return the singleton pricing tiers, creating defaults if missing."""
        setting = PricingService.get_or_create_default()
        return Response(PricingSettingSerializer(setting).data, status=status.HTTP_200_OK)


class AdminPricingSettingUpdateView(APIView):
    """Admin endpoint to replace the singleton parking pricing tiers."""

    permission_classes = [IsAdminRole]

    def put(self, request: Request) -> Response:
        """Validate and update all pricing tier rates."""
        serializer = PricingSettingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = PricingService.update_settings(**serializer.validated_data)
        return Response(PricingSettingSerializer(updated).data, status=status.HTTP_200_OK)
