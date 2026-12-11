"""REST view for listing paginated bidirectional chat messages."""

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from chat.serializers import ChatMessageSerializer
from chat.services import list_chat_messages
from core.enums import SortDirection
from core.pagination import paginate_queryset

CHAT_MESSAGE_ALLOWED_SORT_FIELDS = {
    "id": "id",
    "send_date": "send_date",
}

CHAT_MESSAGE_SEARCH_FIELDS = ("message",)


class ChatMessageListView(APIView):
    """Return paginated bidirectional chat history with a specified peer user."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        """List messages between the current user and ?to_user_id=<id>."""
        queryset = list_chat_messages(
            user=request.user,
            to_user_id=request.query_params.get("to_user_id"),
        )
        result = paginate_queryset(
            queryset=queryset,
            request=request,
            serializer_class=ChatMessageSerializer,
            allowed_sort_fields=CHAT_MESSAGE_ALLOWED_SORT_FIELDS,
            default_order_by="id",
            search_fields=CHAT_MESSAGE_SEARCH_FIELDS,
            default_sort_by=SortDirection.ASC,
        )
        return Response(result, status=status.HTTP_200_OK)
