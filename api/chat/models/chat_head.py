"""ChatHead model tracking per-user conversation summaries."""

from django.conf import settings
from django.db import models
from django.utils import timezone


class ChatHead(models.Model):
    """Inbox summary row representing a user's conversation with a target peer."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="chat_heads",
    )
    target_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="targeted_by_chat_heads",
    )
    last_update_date = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = "chat_heads"
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "target_user"],
                name="uniq_chat_head_user_target",
            )
        ]

    def __str__(self) -> str:
        """Return a concise summary of the chat head relationship."""
        return f"ChatHead(user={self.user_id}, target={self.target_user_id})"
