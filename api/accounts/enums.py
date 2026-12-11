"""Role enumerations for user accounts."""

from django.db import models


class UserRole(models.TextChoices):
    """Closed set of user authorization roles."""

    USER = "USER", "User"
    ADMIN = "ADMIN", "Admin"
