"""Serializer for conversation head inbox summaries."""

from typing import Any

from rest_framework import serializers

from accounts.serializers import UserShareableSerializer
from chat.models import ChatHead
from chat.serializers.chat_message import ChatMessageSerializer
from chat.services import get_last_message_between


class ChatHeadSerializer(serializers.ModelSerializer):
    """Serialize a ChatHead with shareable target_user and latest message."""

    target_user = UserShareableSerializer(read_only=True)
    last_chat = serializers.SerializerMethodField()

    class Meta:
        model = ChatHead
        fields = (
            "id",
            "user_id",
            "target_user_id",
            "last_update_date",
            "target_user",
            "last_chat",
        )
        read_only_fields = fields

    def get_last_chat(self, instance: ChatHead) -> dict[str, Any] | None:
        """Fetch and serialize the most recent message for this conversation."""
        last_message = get_last_message_between(
            instance.user_id,
            instance.target_user_id,
        )
        if last_message is None:
            return None
        return ChatMessageSerializer(last_message).data
