"""Self-service and shareable user profile views."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.serializers import (
    UserFullSerializer,
    UserShareableSerializer,
    UserUpdateSerializer,
)
from accounts.services import get_user_by_id_or_404, update_user_profile


class UserMeView(APIView):
    """Read or update the authenticated user's own profile."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """Return full profile details for the authenticated user."""
        return Response(UserFullSerializer(request.user).data, status=status.HTTP_200_OK)

    def patch(self, request: Request) -> Response:
        """Update editable profile fields for the authenticated user."""
        serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated_user = update_user_profile(request.user, serializer.validated_data)
        return Response(UserFullSerializer(updated_user).data, status=status.HTTP_200_OK)


class UserDetailView(APIView):
    """Retrieve shareable user details for another user without sensitive citizen_id."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request, user_id: int) -> Response:
        """Return shareable profile fields for the requested user ID."""
        user = get_user_by_id_or_404(user_id)
        return Response(UserShareableSerializer(user).data, status=status.HTTP_200_OK)
