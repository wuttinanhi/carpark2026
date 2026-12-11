"""Shared enums for the API."""

from django.db import models


class SortDirection(models.TextChoices):
    """Supported pagination sort directions."""

    ASC = "ASC", "Ascending"
    DESC = "DESC", "Descending"
