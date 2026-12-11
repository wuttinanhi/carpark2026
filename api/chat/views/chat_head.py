"""REST view for listing paginated conversation heads."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from chat.serializers import ChatHeadSerializer
from chat.services import list_chat_heads
from core.enums import SortDirection
from core.pagination import paginate_queryset

CHAT_HEAD_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "last_update_date": "last_update_date",
}

CHAT_HEAD_SEARCH_FIELDS = (
    "target_user__username",
    "target_user__firstname",
    "target_user__lastname",
    "target_user__email",
)


class ChatHeadListView(APIView):
    """Return paginated ChatHead summaries for the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """List conversation heads sorted by last_update_date DESC by default."""
        result = paginate_queryset(
            queryset=list_chat_heads(request.user),
            request=request,
            serializer_class=ChatHeadSerializer,
            allowed_sort_fields=CHAT_HEAD_ALLOWED_SORT_FIELDS,
            default_order_by="last_update_date",
            search_fields=CHAT_HEAD_SEARCH_FIELDS,
            default_sort_by=SortDirection.DESC,
        )
        return Response(result, status=status.HTTP_200_OK)
