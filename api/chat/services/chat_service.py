"""Chat domain services for messaging, conversation heads, and history queries."""

from typing import Any

from django.db import transaction
from django.db.models import Q, QuerySet
from rest_framework.exceptions import ValidationError

from accounts.models import User
from accounts.services import get_user_by_id_or_404
from chat.models import ChatHead, ChatMessage


def _parse_positive_user_id(raw_to_user_id: Any) -> int:
    """Validate and parse a target user ID as a positive integer."""
    if raw_to_user_id is None or raw_to_user_id == "":
        raise ValidationError({"to_user_id": ["to_user_id is required."]})
    if isinstance(raw_to_user_id, bool | float):
        raise ValidationError({"to_user_id": ["to_user_id must be a positive integer."]})
    try:
        parsed = int(raw_to_user_id)
    except (TypeError, ValueError) as exc:
        raise ValidationError(
            {"to_user_id": ["to_user_id must be a positive integer."]}
        ) from exc
    if parsed <= 0:
        raise ValidationError({"to_user_id": ["to_user_id must be a positive integer."]})
    return parsed


def send_message(from_user: User, to_user_id: Any, message_text: Any) -> ChatMessage:
    """Persist a direct chat message and atomically upsert both users' ChatHeads.

    Args:
        from_user: Authenticated sender user instance.
        to_user_id: Target recipient user ID.
        message_text: Raw message body to validate and trim.
    """
    if not isinstance(message_text, str):
        raise ValidationError({"message": ["Message must be a non-empty string."]})
    trimmed_message = message_text.strip()
    if not trimmed_message:
        raise ValidationError({"message": ["Message cannot be empty."]})

    parsed_to_user_id = _parse_positive_user_id(to_user_id)
    target_user = get_user_by_id_or_404(parsed_to_user_id)

    with transaction.atomic():
        chat_message = ChatMessage.objects.create(
            from_user=from_user,
            to_user=target_user,
            message=trimmed_message,
        )
        head_pairs = [(from_user, target_user)]
        if target_user.id != from_user.id:
            head_pairs.append((target_user, from_user))
        for owner, peer in head_pairs:
            ChatHead.objects.update_or_create(
                user=owner,
                target_user=peer,
                defaults={"last_update_date": chat_message.send_date},
            )

    return chat_message


def list_chat_heads(user: User) -> QuerySet[ChatHead]:
    """Return conversation heads owned by the given user with target users preloaded."""
    return ChatHead.objects.select_related("target_user").filter(user=user)


def list_chat_messages(user: User, to_user_id: Any) -> QuerySet[ChatMessage]:
    """Return bidirectional chat messages between the user and validated target peer.

    Args:
        user: Authenticated requester user instance.
        to_user_id: Raw peer user ID query parameter.
    """
    parsed_to_user_id = _parse_positive_user_id(to_user_id)
    target_user = get_user_by_id_or_404(parsed_to_user_id)
    return ChatMessage.objects.filter(
        Q(from_user=user, to_user=target_user)
        | Q(from_user=target_user, to_user=user)
    )


def get_last_message_between(user_a_id: int, user_b_id: int) -> ChatMessage | None:
    """Return the latest message exchanged between two user IDs, or None."""
    return (
        ChatMessage.objects.filter(
            Q(from_user_id=user_a_id, to_user_id=user_b_id)
            | Q(from_user_id=user_b_id, to_user_id=user_a_id)
        )
        .order_by("-send_date", "-id")
        .first()
    )
