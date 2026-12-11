"""Idempotent management command to create or update the default admin account."""

import os

from django.core.management.base import BaseCommand

from accounts.enums import UserRole
from accounts.models import User


class Command(BaseCommand):
    """Create or update the initial admin user from ADMIN_EMAIL and ADMIN_PASSWORD."""

    help = "Idempotently create or update the admin user from environment variables."

    def handle(self, *args, **options) -> None:
        """Create the admin user if missing, or ensure admin role and password match env."""
        email = os.environ.get("ADMIN_EMAIL", "admin@example.com").strip().lower()
        password = os.environ.get("ADMIN_PASSWORD", "adminpwd")

        user = User.objects.filter(email=email).first()
        if user is None:
            username = "admin"
            if User.objects.filter(username=username).exists():
                username = email.split("@", maxsplit=1)[0][:50]
            user = User.objects.create_superuser(
                email=email,
                password=password,
                username=username,
                firstname="Admin",
                lastname="Admin",
                phone_number="0123456789",
                citizen_id="1234567891011",
            )
            self.stdout.write(self.style.SUCCESS(f"Created admin user: {user.email}"))
            return

        user.role = UserRole.ADMIN
        user.is_staff = True
        user.is_superuser = True
        user.is_active = True
        user.set_password(password)
        user.save(update_fields=["role", "is_staff", "is_superuser", "is_active", "password"])
        self.stdout.write(self.style.SUCCESS(f"Updated admin user: {user.email}"))
