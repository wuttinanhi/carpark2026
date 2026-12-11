"""Django admin registration for chat models."""

from django.contrib import admin

from chat.models import ChatHead, ChatMessage


@admin.register(ChatMessage)
class ChatMessageAdmin(admin.ModelAdmin):
    """Admin list configuration for direct chat messages."""

    list_display = ("id", "from_user", "to_user", "send_date")
    search_fields = ("from_user__email", "to_user__email", "message")
    ordering = ("id",)


@admin.register(ChatHead)
class ChatHeadAdmin(admin.ModelAdmin):
    """Admin list configuration for conversation heads."""

    list_display = ("id", "user", "target_user", "last_update_date")
    search_fields = ("user__email", "target_user__email")
    ordering = ("id",)
