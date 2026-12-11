"""Car model for registered vehicles."""

from django.conf import settings
from django.db import models


class Car(models.Model):
    """Registered vehicle owned by a user."""

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="cars",
    )
    license_plate = models.CharField(max_length=100, unique=True)
    car_type = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "cars"
        ordering = ["id"]

    def __str__(self) -> str:
        """Return a readable identifier for the car."""
        return f"{self.license_plate} ({self.car_type})"
