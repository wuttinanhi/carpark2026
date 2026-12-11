"""Reservation model tracking vehicle parking sessions."""

from django.conf import settings
from django.db import models
from django.utils import timezone


class Reservation(models.Model):
    """Active or completed parking reservation linking user, car, and parking lot."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reservations",
    )
    car = models.ForeignKey(
        "cars.Car",
        on_delete=models.SET_NULL,
        null=True,
        related_name="reservations",
    )
    parking_lot = models.ForeignKey(
        "parking_lots.ParkingLot",
        on_delete=models.SET_NULL,
        null=True,
        related_name="reservations",
    )
    start_time = models.DateTimeField(default=timezone.now)
    end_time = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "reservations"
        ordering = ["id"]

    def __str__(self) -> str:
        """Return a readable summary of the reservation."""
        state = "active" if self.end_time is None else "ended"
        return f"Reservation #{self.id} ({state})"
