"""Tests for chat REST endpoints (/api/v1/chat/heads/ and /api/v1/chat/messages/)."""

from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from chat.models import ChatHead, ChatMessage
from chat.services import send_message

CHAT_HEADS_URL = "/api/v1/chat/heads/"
CHAT_MESSAGES_URL = "/api/v1/chat/messages/"


@pytest.mark.django_db
class TestChatHeadsEndpoint:
    """Verify authentication, serialization, sorting, and search on chat heads."""

    def test_requires_authentication(self, api_client: APIClient) -> None:
        """Unauthenticated requests to chat heads must receive 401."""
        response = api_client.get(CHAT_HEADS_URL)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_lists_heads_sorted_by_last_update_desc_with_last_chat_and_shareable_user(
        self,
        sender_client: APIClient,
        sender_user: User,
        recipient_user: User,
        third_user: User,
    ) -> None:
        """List only caller's heads ordered newest first with target_user and last_chat."""
        older_msg = send_message(sender_user, recipient_user.id, "Hello Mali")
        newer_msg = send_message(third_user, sender_user.id, "Hello from admin")

        # Force deterministic timestamps to test last_update_date DESC ordering.
        now = timezone.now()
        ChatHead.objects.filter(user=sender_user, target_user=recipient_user).update(
            last_update_date=now - timedelta(minutes=10)
        )
        ChatHead.objects.filter(user=sender_user, target_user=third_user).update(
            last_update_date=now
        )

        # Unrelated head owned by recipient_user must not leak into sender's list.
        ChatHead.objects.create(user=recipient_user, target_user=third_user)

        response = sender_client.get(CHAT_HEADS_URL)
        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert body["total_items"] == 2
        assert len(body["data"]) == 2

        first_head, second_head = body["data"]
        assert first_head["user_id"] == sender_user.id
        assert first_head["target_user_id"] == third_user.id
        assert first_head["target_user"]["username"] == third_user.username
        assert "citizen_id" not in first_head["target_user"]
        assert first_head["last_chat"]["id"] == newer_msg.id
        assert first_head["last_chat"]["message"] == "Hello from admin"

        assert second_head["target_user_id"] == recipient_user.id
        assert second_head["last_chat"]["id"] == older_msg.id

    def test_head_with_no_messages_returns_null_last_chat(
        self,
        sender_client: APIClient,
        sender_user: User,
        recipient_user: User,
    ) -> None:
        """A ChatHead without persisted messages serializes last_chat as null."""
        ChatHead.objects.create(user=sender_user, target_user=recipient_user)

        response = sender_client.get(CHAT_HEADS_URL)
        assert response.status_code == status.HTTP_200_OK
        data = response.json()["data"]
        assert len(data) == 1
        assert data[0]["last_chat"] is None

    def test_search_filters_by_target_user_fields(
        self,
        sender_client: APIClient,
        sender_user: User,
        recipient_user: User,
        third_user: User,
    ) -> None:
        """Search query filters heads by target_user username, name, or email."""
        send_message(sender_user, recipient_user.id, "Ping Mali")
        send_message(sender_user, third_user.id, "Ping Niran")

        by_firstname = sender_client.get(CHAT_HEADS_URL, {"search": "Mali"})
        assert by_firstname.status_code == status.HTTP_200_OK
        assert [item["target_user_id"] for item in by_firstname.json()["data"]] == [
            recipient_user.id
        ]

        by_email = sender_client.get(CHAT_HEADS_URL, {"search": "third@example"})
        assert by_email.status_code == status.HTTP_200_OK
        assert [item["target_user_id"] for item in by_email.json()["data"]] == [third_user.id]

    def test_invalid_sort_or_order_field_returns_400(
        self,
        sender_client: APIClient,
    ) -> None:
        """Invalid order_by or sort_by query parameters raise 400 validation errors."""
        bad_order = sender_client.get(CHAT_HEADS_URL, {"order_by": "user_id"})
        assert bad_order.status_code == status.HTTP_400_BAD_REQUEST

        bad_sort = sender_client.get(CHAT_HEADS_URL, {"sort_by": "RANDOM"})
        assert bad_sort.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestChatMessagesEndpoint:
    """Verify authentication, validation, bidirectional history, sorting, and search."""

    def test_requires_authentication(self, api_client: APIClient, recipient_user: User) -> None:
        """Unauthenticated requests to chat messages must receive 401."""
        response = api_client.get(CHAT_MESSAGES_URL, {"to_user_id": recipient_user.id})
        assert response.status_code == status.HTTP_401_UNAUTHORIZED

    def test_missing_or_invalid_to_user_id_returns_400(
        self,
        sender_client: APIClient,
    ) -> None:
        """Missing, non-integer, zero, or negative to_user_id returns 400."""
        invalid_params = [
            {},
            {"to_user_id": ""},
            {"to_user_id": "abc"},
            {"to_user_id": "0"},
            {"to_user_id": "-5"},
        ]
        for params in invalid_params:
            response = sender_client.get(CHAT_MESSAGES_URL, params)
            assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_unknown_to_user_id_returns_404(self, sender_client: APIClient) -> None:
        """Valid integer ID for a non-existent user returns 404."""
        response = sender_client.get(CHAT_MESSAGES_URL, {"to_user_id": 999999})
        assert response.status_code == status.HTTP_404_NOT_FOUND

    def test_returns_bidirectional_messages_sorted_asc_by_default(
        self,
        sender_client: APIClient,
        sender_user: User,
        recipient_user: User,
        third_user: User,
    ) -> None:
        """Fetch both sent and received messages with target peer ordered by id ASC."""
        msg1 = send_message(sender_user, recipient_user.id, "First message")
        msg2 = send_message(recipient_user, sender_user.id, "Reply message")
        # Unrelated conversation must be excluded.
        send_message(recipient_user, third_user.id, "Private peer message")

        response = sender_client.get(CHAT_MESSAGES_URL, {"to_user_id": recipient_user.id})
        assert response.status_code == status.HTTP_200_OK
        body = response.json()
        assert body["total_items"] == 2
        assert [item["id"] for item in body["data"]] == [msg1.id, msg2.id]
        assert body["data"][0]["from_user_id"] == sender_user.id
        assert body["data"][0]["to_user_id"] == recipient_user.id
        assert body["data"][1]["from_user_id"] == recipient_user.id
        assert body["data"][1]["to_user_id"] == sender_user.id

    def test_pagination_sorting_and_message_search(
        self,
        sender_client: APIClient,
        sender_user: User,
        recipient_user: User,
    ) -> None:
        """Verify search filtering, send_date DESC sorting, and pagination metadata."""
        now = timezone.now()
        m1 = ChatMessage.objects.create(
            from_user=sender_user,
            to_user=recipient_user,
            message="Gate A is open",
            send_date=now - timedelta(minutes=5),
        )
        m2 = ChatMessage.objects.create(
            from_user=recipient_user,
            to_user=sender_user,
            message="Parked at slot B2",
            send_date=now - timedelta(minutes=2),
        )
        m3 = ChatMessage.objects.create(
            from_user=sender_user,
            to_user=recipient_user,
            message="Gate B is closed",
            send_date=now,
        )

        search_res = sender_client.get(
            CHAT_MESSAGES_URL,
            {"to_user_id": recipient_user.id, "search": "Gate"},
        )
        assert search_res.status_code == status.HTTP_200_OK
        assert [item["id"] for item in search_res.json()["data"]] == [m1.id, m3.id]

        desc_res = sender_client.get(
            CHAT_MESSAGES_URL,
            {
                "to_user_id": recipient_user.id,
                "order_by": "send_date",
                "sort_by": "DESC",
                "page": 1,
                "limit": 2,
            },
        )
        assert desc_res.status_code == status.HTTP_200_OK
        desc_body = desc_res.json()
        assert desc_body["total_items"] == 3
        assert desc_body["total_page"] == 2
        assert [item["id"] for item in desc_body["data"]] == [m3.id, m2.id]
