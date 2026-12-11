"""Serializers for car representations and validation."""

from rest_framework import serializers

from accounts.serializers import UserShareableSerializer
from cars.models import Car


class CarSerializer(serializers.ModelSerializer):
    """Car representation including shareable owner details."""

    owner = UserShareableSerializer(read_only=True)

    class Meta:
        model = Car
        fields = (
            "id",
            "owner_id",
            "license_plate",
            "car_type",
            "owner",
        )
        read_only_fields = fields


class CarWriteSerializer(serializers.ModelSerializer):
    """Validate driver car creation and update payloads."""

    license_plate = serializers.CharField(min_length=1, max_length=100)
    car_type = serializers.CharField(min_length=1, max_length=100)

    class Meta:
        model = Car
        fields = (
            "license_plate",
            "car_type",
        )

    def validate_license_plate(self, value: str) -> str:
        """Trim license plate and enforce case-insensitive uniqueness."""
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("License plate cannot be blank.")

        queryset = Car.objects.filter(license_plate__iexact=cleaned)
        if self.instance is not None:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("A car with this license plate already exists.")
        return cleaned

    def validate_car_type(self, value: str) -> str:
        """Trim car type and reject whitespace-only values."""
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Car type cannot be blank.")
        return cleaned


class AdminCarWriteSerializer(CarWriteSerializer):
    """Validate admin car creation and update payloads with explicit owner assignment."""

    owner_id = serializers.IntegerField(min_value=1)

    class Meta(CarWriteSerializer.Meta):
        fields = (
            "owner_id",
            "license_plate",
            "car_type",
        )
