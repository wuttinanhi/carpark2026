"""Admin user management API views."""

from rest_framework import status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.serializers import UserFullSerializer, UserUpdateSerializer
from accounts.services import delete_user, get_user_by_id_or_404, update_user_profile
from core.pagination import paginate_queryset
from core.permissions import IsAdminRole

USER_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "email": "email",
    "username": "username",
    "firstname": "firstname",
    "lastname": "lastname",
    "phone_number": "phone_number",
    "citizen_id": "citizen_id",
    "role": "role",
    "created_at": "created_at",
}

USER_SEARCH_FIELDS = (
    "email",
    "username",
    "firstname",
    "lastname",
    "phone_number",
    "citizen_id",
)


class AdminUserListView(APIView):
    """Paginated, searchable user list restricted to admins."""

    permission_classes = [IsAdminRole]

    def get(self, request: Request) -> Response:
        """Return paginated full user records filtered by optional search query."""
        result = paginate_queryset(
            queryset=User.objects.all(),
            request=request,
            serializer_class=UserFullSerializer,
            allowed_sort_fields=USER_ALLOWED_SORT_FIELDS,
            default_order_by="id",
            search_fields=USER_SEARCH_FIELDS,
        )
        return Response(result, status=status.HTTP_200_OK)


class AdminUserUpdateView(APIView):
    """Admin endpoint to update or delete a specific user."""

    permission_classes = [IsAdminRole]

    def patch(self, request: Request, user_id: int) -> Response:
        """Validate profile payload and update the target user."""
        target_user = get_user_by_id_or_404(user_id)
        serializer = UserUpdateSerializer(target_user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated_user = update_user_profile(target_user, serializer.validated_data)
        return Response(UserFullSerializer(updated_user).data, status=status.HTTP_200_OK)

    def delete(self, request: Request, user_id: int) -> Response:
        """Delete the target user account."""
        target_user = get_user_by_id_or_404(user_id)
        delete_user(target_user, request.user)
        return Response({"message": "User deleted."}, status=status.HTTP_200_OK)
