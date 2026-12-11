"""Authentication and password domain services."""

from typing import Any

from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.enums import UserRole
from accounts.models import User
from accounts.serializers.user import UserFullSerializer


def register_user(validated_data: dict[str, Any]) -> User:
    """Create a standard USER account from validated registration data."""
    return User.objects.create_user(
        email=validated_data["email"],
        password=validated_data["password"],
        username=validated_data["username"],
        firstname=validated_data["firstname"],
        lastname=validated_data["lastname"],
        phone_number=validated_data["phone_number"],
        citizen_id=validated_data["citizen_id"],
        role=UserRole.USER,
    )


def authenticate_user(email: str, password: str) -> User:
    """Authenticate an active user by email and password or raise 401."""
    normalized_email = email.strip().lower()
    user = User.objects.filter(email=normalized_email, is_active=True).first()
    if user is None or not user.check_password(password):
        raise AuthenticationFailed("Invalid credentials.")
    return user


def build_token_pair_for_user(user: User) -> dict[str, Any]:
    """Generate access/refresh JWT pair alongside serialized user details."""
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserFullSerializer(user).data,
    }


def change_user_password(user: User, new_password: str) -> None:
    """Hash and persist a new password for the given user."""
    user.set_password(new_password)
    user.save(update_fields=["password"])
