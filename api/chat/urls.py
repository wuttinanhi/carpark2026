"""URL routes for chat REST endpoints."""

from django.urls import path

from chat.views import ChatHeadListView, ChatMessageListView

urlpatterns = [
    path("chat/heads/", ChatHeadListView.as_view(), name="chat-head-list"),
    path("chat/messages/", ChatMessageListView.as_view(), name="chat-message-list"),
]
