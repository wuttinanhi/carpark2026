"""User lookup and profile update domain services."""

from typing import Any

from rest_framework.exceptions import NotFound

from accounts.models import User


def get_user_by_id_or_404(user_id: int) -> User:
    """Fetch a user by primary key or raise NotFound."""
    user = User.objects.filter(pk=user_id).first()
    if user is None:
        raise NotFound("User not found.")
    return user


def update_user_profile(user: User, validated_data: dict[str, Any]) -> User:
    """Apply validated profile field updates and persist only changed columns."""
    editable_fields = ("firstname", "lastname", "phone_number", "citizen_id")
    updated_fields: list[str] = []

    for field in editable_fields:
        if field in validated_data:
            setattr(user, field, validated_data[field])
            updated_fields.append(field)

    if updated_fields:
        user.save(update_fields=updated_fields)

    return user
