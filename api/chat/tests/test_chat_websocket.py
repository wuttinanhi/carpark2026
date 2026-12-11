"""Async WebSocket tests for /ws/chat/ using Django Channels WebsocketCommunicator."""

import pytest
from channels.db import database_sync_to_async
from channels.testing import WebsocketCommunicator
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User
from chat.enums import ChatSocketEventType
from chat.models import ChatHead, ChatMessage
from config.asgi import application


def _access_token_for(user: User) -> str:
    """Return a signed SimpleJWT access token string for the given user."""
    return str(RefreshToken.for_user(user).access_token)


@pytest.mark.asyncio
@pytest.mark.django_db(transaction=True)
class TestChatWebSocket:
    """Verify WebSocket JWT authentication, message delivery, persistence, and errors."""

    async def test_rejects_unauthenticated_connection(self) -> None:
        """Missing token must close the WebSocket with code 4001."""
        communicator = WebsocketCommunicator(application, "/ws/chat/")
        connected, close_code = await communicator.connect()
        assert connected is False
        assert close_code == 4001

    async def test_rejects_invalid_jwt_token(self) -> None:
        """Malformed or invalid JWT token must close the WebSocket with code 4001."""
        communicator = WebsocketCommunicator(application, "/ws/chat/?token=invalid.jwt.token")
        connected, close_code = await communicator.connect()
        assert connected is False
        assert close_code == 4001

    async def test_rejects_refresh_token_and_inactive_user(
        self,
        sender_user: User,
    ) -> None:
        """Refresh tokens and inactive accounts must be rejected with code 4001."""
        refresh_token = str(RefreshToken.for_user(sender_user))
        refresh_comm = WebsocketCommunicator(application, f"/ws/chat/?token={refresh_token}")
        connected, close_code = await refresh_comm.connect()
        assert connected is False
        assert close_code == 4001

        await database_sync_to_async(
            lambda: User.objects.filter(pk=sender_user.id).update(is_active=False)
        )()
        access_token = _access_token_for(sender_user)
        inactive_comm = WebsocketCommunicator(application, f"/ws/chat/?token={access_token}")
        connected, close_code = await inactive_comm.connect()
        assert connected is False
        assert close_code == 4001

    async def test_delivers_message_to_sender_and_recipient_and_persists_chat_heads(
        self,
        sender_user: User,
        recipient_user: User,
    ) -> None:
        """Sending chat.send persists ChatMessage + both ChatHeads and notifies both peers."""
        sender_token = _access_token_for(sender_user)
        recipient_token = _access_token_for(recipient_user)

        sender_comm = WebsocketCommunicator(application, f"/ws/chat/?token={sender_token}")
        recipient_comm = WebsocketCommunicator(application, f"/ws/chat/?token={recipient_token}")

        try:
            sender_ok, _ = await sender_comm.connect()
            recipient_ok, _ = await recipient_comm.connect()
            assert sender_ok is True
            assert recipient_ok is True

            await sender_comm.send_json_to(
                {
                    "type": ChatSocketEventType.CHAT_SEND,
                    "to_user_id": recipient_user.id,
                    "message": "  On my way to slot A1  ",
                }
            )

            sender_event = await sender_comm.receive_json_from()
            recipient_event = await recipient_comm.receive_json_from()

            assert sender_event["type"] == ChatSocketEventType.CHAT_RECEIVE
            assert recipient_event["type"] == ChatSocketEventType.CHAT_RECEIVE
            assert sender_event["data"] == recipient_event["data"]

            payload = sender_event["data"]
            assert payload["from_user_id"] == sender_user.id
            assert payload["to_user_id"] == recipient_user.id
            assert payload["message"] == "On my way to slot A1"

            message_count = await database_sync_to_async(ChatMessage.objects.count)()
            assert message_count == 1

            sender_head = await database_sync_to_async(
                lambda: ChatHead.objects.filter(
                    user=sender_user,
                    target_user=recipient_user,
                ).first()
            )()
            recipient_head = await database_sync_to_async(
                lambda: ChatHead.objects.filter(
                    user=recipient_user,
                    target_user=sender_user,
                ).first()
            )()
            assert sender_head is not None
            assert recipient_head is not None

            # Send a reply and ensure existing ChatHeads are updated rather than duplicated.
            await recipient_comm.send_json_to(
                {
                    "type": ChatSocketEventType.CHAT_SEND,
                    "to_user_id": sender_user.id,
                    "message": "See you there",
                }
            )
            _ = await sender_comm.receive_json_from()
            _ = await recipient_comm.receive_json_from()

            head_count = await database_sync_to_async(ChatHead.objects.count)()
            assert head_count == 2
        finally:
            await sender_comm.disconnect()
            await recipient_comm.disconnect()

    async def test_self_chat_delivers_once_without_duplicate(
        self,
        sender_user: User,
    ) -> None:
        """Sending a message to oneself emits chat.receive exactly once."""
        token = _access_token_for(sender_user)
        comm = WebsocketCommunicator(application, f"/ws/chat/?token={token}")
        try:
            connected, _ = await comm.connect()
            assert connected is True

            await comm.send_json_to(
                {
                    "type": ChatSocketEventType.CHAT_SEND,
                    "to_user_id": sender_user.id,
                    "message": "Note to self",
                }
            )
            event = await comm.receive_json_from()
            assert event["type"] == ChatSocketEventType.CHAT_RECEIVE
            assert event["data"]["message"] == "Note to self"
            assert await comm.receive_nothing(timeout=0.1) is True

            head_count = await database_sync_to_async(ChatHead.objects.count)()
            assert head_count == 1
        finally:
            await comm.disconnect()

    async def test_invalid_payloads_emit_chat_error_without_crashing(
        self,
        sender_user: User,
        recipient_user: User,
    ) -> None:
        """Bad JSON, wrong type, blank message, or unknown target emit chat.error cleanly."""
        token = _access_token_for(sender_user)
        comm = WebsocketCommunicator(application, f"/ws/chat/?token={token}")
        try:
            connected, _ = await comm.connect()
            assert connected is True

            # Invalid JSON frame.
            await comm.send_to(text_data="{invalid json")
            err1 = await comm.receive_json_from()
            assert err1["type"] == ChatSocketEventType.CHAT_ERROR
            assert isinstance(err1["error"], str) and err1["error"]

            # Unsupported event type.
            await comm.send_json_to({"type": "chat.unknown", "to_user_id": recipient_user.id})
            err2 = await comm.receive_json_from()
            assert err2["type"] == ChatSocketEventType.CHAT_ERROR

            # Blank message.
            await comm.send_json_to(
                {
                    "type": ChatSocketEventType.CHAT_SEND,
                    "to_user_id": recipient_user.id,
                    "message": "   ",
                }
            )
            err3 = await comm.receive_json_from()
            assert err3["type"] == ChatSocketEventType.CHAT_ERROR

            # Unknown recipient user.
            await comm.send_json_to(
                {
                    "type": ChatSocketEventType.CHAT_SEND,
                    "to_user_id": 999999,
                    "message": "Hello nobody",
                }
            )
            err4 = await comm.receive_json_from()
            assert err4["type"] == ChatSocketEventType.CHAT_ERROR

            # Consumer must still be alive and able to deliver valid messages.
            await comm.send_json_to(
                {
                    "type": ChatSocketEventType.CHAT_SEND,
                    "to_user_id": recipient_user.id,
                    "message": "Still connected",
                }
            )
            ok_event = await comm.receive_json_from()
            assert ok_event["type"] == ChatSocketEventType.CHAT_RECEIVE
            assert ok_event["data"]["message"] == "Still connected"
        finally:
            await comm.disconnect()
