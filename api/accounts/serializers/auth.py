"""Serializers for authentication and password management endpoints."""

from rest_framework import serializers

from accounts.models import User


class RegisterSerializer(serializers.ModelSerializer):
    """Validate and deserialize user registration payloads."""

    password = serializers.CharField(write_only=True, min_length=8, max_length=128)
    username = serializers.CharField(min_length=3, max_length=50)
    firstname = serializers.CharField(min_length=1, max_length=50)
    lastname = serializers.CharField(min_length=1, max_length=50)
    phone_number = serializers.CharField(min_length=1, max_length=20)
    citizen_id = serializers.CharField(min_length=1, max_length=20)

    class Meta:
        model = User
        fields = (
            "email",
            "password",
            "username",
            "firstname",
            "lastname",
            "phone_number",
            "citizen_id",
        )

    def validate_email(self, value: str) -> str:
        """Normalize email to lowercase and enforce case-insensitive uniqueness."""
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate_username(self, value: str) -> str:
        """Trim whitespace and enforce case-insensitive username uniqueness."""
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError("Ensure this field has at least 3 characters.")
        if User.objects.filter(username__iexact=cleaned).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return cleaned


class LoginSerializer(serializers.Serializer):
    """Validate email and password login credentials."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate_email(self, value: str) -> str:
        """Normalize login email for consistent lookup."""
        return value.strip().lower()


class ChangePasswordSerializer(serializers.Serializer):
    """Validate self-service password change request."""

    password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8, max_length=128)


class AdminChangePasswordSerializer(serializers.Serializer):
    """Validate admin password reset request for a target user."""

    user_id = serializers.IntegerField(min_value=1)
    new_password = serializers.CharField(write_only=True, min_length=8, max_length=128)
