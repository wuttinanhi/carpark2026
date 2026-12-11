"""App configuration for real-time chat."""

from django.apps import AppConfig


class ChatConfig(AppConfig):
    """Configuration for the chat app."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "chat"
