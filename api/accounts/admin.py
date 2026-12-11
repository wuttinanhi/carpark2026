"""Django admin registration for custom User model."""

from django.contrib import admin

from accounts.models import User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    """Admin list configuration for User accounts."""

    list_display = ("id", "email", "username", "firstname", "lastname", "role", "is_active")
    list_filter = ("role", "is_active", "is_staff")
    search_fields = ("email", "username", "firstname", "lastname", "phone_number", "citizen_id")
    ordering = ("id",)
