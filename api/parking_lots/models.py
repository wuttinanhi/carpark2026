"""ParkingLot model for physical parking spaces."""

from django.db import models


class ParkingLot(models.Model):
    """Physical parking lot space with location label and open/closed status."""

    location = models.CharField(max_length=100)
    open_status = models.BooleanField(default=True)

    class Meta:
        db_table = "parking_lots"
        ordering = ["id"]

    def __str__(self) -> str:
        """Return a readable identifier for the parking lot."""
        status_label = "open" if self.open_status else "closed"
        return f"{self.location} ({status_label})"
