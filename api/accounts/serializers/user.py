"""Serializers for user profile representations and updates."""

from rest_framework import serializers

from accounts.models import User


class UserFullSerializer(serializers.ModelSerializer):
    """Full user representation including citizen_id for self and admins."""

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "username",
            "firstname",
            "lastname",
            "phone_number",
            "citizen_id",
            "role",
        )
        read_only_fields = fields


class UserShareableSerializer(serializers.ModelSerializer):
    """Publicly shareable user representation omitting sensitive citizen_id."""

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "username",
            "firstname",
            "lastname",
            "phone_number",
            "role",
        )
        read_only_fields = fields


class UserUpdateSerializer(serializers.ModelSerializer):
    """Validate editable user profile fields."""

    firstname = serializers.CharField(min_length=1, max_length=50)
    lastname = serializers.CharField(min_length=1, max_length=50)
    phone_number = serializers.CharField(min_length=1, max_length=20)
    citizen_id = serializers.CharField(min_length=1, max_length=20)

    class Meta:
        model = User
        fields = (
            "firstname",
            "lastname",
            "phone_number",
            "citizen_id",
        )
