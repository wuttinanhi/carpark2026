"""Custom User model for authentication and profile management."""

from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models

from accounts.enums import UserRole
from accounts.managers import UserManager


class User(AbstractBaseUser, PermissionsMixin):
    """Application user account using email for login and role-based access control."""

    email = models.EmailField(unique=True)
    username = models.CharField(max_length=50, unique=True)
    firstname = models.CharField(max_length=50)
    lastname = models.CharField(max_length=50)
    phone_number = models.CharField(max_length=20)
    citizen_id = models.CharField(max_length=20)
    role = models.CharField(
        max_length=20,
        choices=UserRole.choices,
        default=UserRole.USER,
    )
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username", "firstname", "lastname", "phone_number", "citizen_id"]

    class Meta:
        db_table = "users"
        ordering = ["id"]

    def __str__(self) -> str:
        """Return a readable identifier for the user."""
        return f"{self.email} ({self.role})"
