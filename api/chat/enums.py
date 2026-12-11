"""Enums for real-time chat WebSocket events."""

from django.db import models


class ChatSocketEventType(models.TextChoices):
    """WebSocket event types exchanged between clients and ChatConsumer."""

    CHAT_SEND = "chat.send", "Chat Send"
    CHAT_RECEIVE = "chat.receive", "Chat Receive"
    CHAT_ERROR = "chat.error", "Chat Error"
