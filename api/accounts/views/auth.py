"""Authentication and password management API views."""

from rest_framework import status
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from accounts.serializers import (
    AdminChangePasswordSerializer,
    ChangePasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
)
from accounts.services import (
    authenticate_user,
    build_token_pair_for_user,
    change_user_password,
    get_user_by_id_or_404,
    register_user,
)
from core.permissions import IsAdminRole


class RegisterView(APIView):
    """Register a new standard user account."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        """Validate registration payload and create user."""
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        register_user(serializer.validated_data)
        return Response(
            {"message": "Successfully registered"},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """Authenticate credentials and issue access/refresh JWT tokens."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def get_authenticate_header(self, request: Request) -> str:
        """Ensure DRF preserves 401 status when AuthenticationFailed is raised."""
        return 'Bearer realm="api"'

    def post(self, request: Request) -> Response:
        """Verify email/password and return token pair plus user profile."""
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate_user(
            serializer.validated_data["email"],
            serializer.validated_data["password"],
        )
        return Response(build_token_pair_for_user(user), status=status.HTTP_200_OK)


class RefreshView(TokenRefreshView):
    """Issue a new access token from a valid refresh token."""

    authentication_classes = []
    permission_classes = [AllowAny]


class ChangePasswordView(APIView):
    """Allow an authenticated user to change their own password."""

    permission_classes = [IsAuthenticated]

    def patch(self, request: Request) -> Response:
        """Verify current password and apply the new password."""
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if not request.user.check_password(serializer.validated_data["password"]):
            raise AuthenticationFailed("Invalid password.")

        change_user_password(request.user, serializer.validated_data["new_password"])
        return Response(
            {"message": "Successfully changed password."},
            status=status.HTTP_200_OK,
        )


class AdminChangePasswordView(APIView):
    """Allow an admin to reset any user's password."""

    permission_classes = [IsAdminRole]

    def patch(self, request: Request) -> Response:
        """Look up target user and update their password."""
        serializer = AdminChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        target_user = get_user_by_id_or_404(serializer.validated_data["user_id"])
        change_user_password(target_user, serializer.validated_data["new_password"])
        return Response(
            {"message": "Successfully changed user password."},
            status=status.HTTP_200_OK,
        )
