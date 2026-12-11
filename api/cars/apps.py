"""App configuration for cars."""

from django.apps import AppConfig


class CarsConfig(AppConfig):
    """Configuration for the cars app."""

    default_auto_field = "django.db.models.BigAutoField"
    name = "cars"
