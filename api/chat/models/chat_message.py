"""ChatMessage model storing direct user-to-user chat messages."""

from django.conf import settings
from django.db import models
from django.utils import timezone


class ChatMessage(models.Model):
    """Direct chat message exchanged between two application users."""

    from_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sent_messages",
    )
    to_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="received_messages",
    )
    message = models.TextField()
    send_date = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = "chat_messages"
        ordering = ["id"]

    def __str__(self) -> str:
        """Return a concise summary of the chat message."""
        return f"ChatMessage({self.from_user_id} -> {self.to_user_id})"
