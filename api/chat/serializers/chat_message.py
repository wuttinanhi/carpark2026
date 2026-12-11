"""Serializer for direct chat messages."""

from rest_framework import serializers

from chat.models import ChatMessage


class ChatMessageSerializer(serializers.ModelSerializer):
    """Serialize a direct chat message matching the shared ChatMessage DTO."""

    class Meta:
        model = ChatMessage
        fields = (
            "id",
            "from_user_id",
            "to_user_id",
            "message",
            "send_date",
        )
        read_only_fields = fields
