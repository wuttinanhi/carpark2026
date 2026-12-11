"""Django Channels WebSocket consumer for real-time direct messaging."""

import json
from typing import Any

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from rest_framework.exceptions import NotFound, ValidationError

from chat.enums import ChatSocketEventType
from chat.serializers import ChatMessageSerializer
from chat.services import send_message
from core.exceptions import extract_error_message

UNAUTHENTICATED_CLOSE_CODE = 4001


@database_sync_to_async
def _persist_and_serialize_message(
    from_user: Any,
    to_user_id: Any,
    message_text: Any,
) -> dict[str, Any]:
    """Create a ChatMessage with updated ChatHeads and serialize the DTO."""
    chat_message = send_message(
        from_user=from_user,
        to_user_id=to_user_id,
        message_text=message_text,
    )
    return dict(ChatMessageSerializer(chat_message).data)


class ChatConsumer(AsyncJsonWebsocketConsumer):
    """Authenticated WebSocket consumer handling chat.send and chat.receive events."""

    async def connect(self) -> None:
        """Accept authenticated users into their personal channel group or close with 4001."""
        user = self.scope.get("user")
        if user is None or not user.is_authenticated:
            await self.close(code=UNAUTHENTICATED_CLOSE_CODE)
            return

        self.user = user
        self.user_group_name = f"user_{user.id}"
        await self.channel_layer.group_add(self.user_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code: int) -> None:
        """Remove the socket from its user group on disconnect."""
        group_name = getattr(self, "user_group_name", None)
        if group_name and self.channel_layer is not None:
            await self.channel_layer.group_discard(group_name, self.channel_name)

    async def receive(
        self,
        text_data: str | None = None,
        bytes_data: bytes | None = None,
        **kwargs: Any,
    ) -> None:
        """Decode incoming WebSocket text frames safely without crashing on bad JSON."""
        if not text_data:
            await self._send_error("Invalid WebSocket payload: expected JSON text.")
            return
        try:
            content = await self.decode_json(text_data)
        except json.JSONDecodeError:
            await self._send_error("Invalid JSON payload.")
            return
        await self.receive_json(content, **kwargs)

    async def receive_json(self, content: Any, **kwargs: Any) -> None:
        """Validate chat.send payloads, persist messages, and broadcast to both users."""
        if not isinstance(content, dict):
            await self._send_error("WebSocket payload must be a JSON object.")
            return

        if content.get("type") != ChatSocketEventType.CHAT_SEND:
            await self._send_error("Unsupported chat event type.")
            return

        try:
            payload = await _persist_and_serialize_message(
                from_user=self.user,
                to_user_id=content.get("to_user_id"),
                message_text=content.get("message"),
            )
        except (ValidationError, NotFound) as exc:
            await self._send_error(extract_error_message(exc.detail))
            return

        recipient_group = f"user_{payload['to_user_id']}"
        target_groups = [self.user_group_name]
        if recipient_group != self.user_group_name:
            target_groups.append(recipient_group)

        for group_name in target_groups:
            await self.channel_layer.group_send(
                group_name,
                {
                    "type": "chat.message",
                    "payload": payload,
                },
            )

    async def chat_message(self, event: dict[str, Any]) -> None:
        """Deliver a broadcast chat message to this WebSocket connection."""
        await self.send_json(
            {
                "type": ChatSocketEventType.CHAT_RECEIVE,
                "data": event["payload"],
            }
        )

    async def _send_error(self, message: str) -> None:
        """Emit a structured chat.error payload to the sender without closing."""
        await self.send_json(
            {
                "type": ChatSocketEventType.CHAT_ERROR,
                "error": message,
            }
        )
