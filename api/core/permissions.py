"""Shared DRF permission classes."""

from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView

from accounts.enums import UserRole


class IsAdminRole(BasePermission):
    """Allow access only to authenticated users with the ADMIN role."""

    message = "Admin access required."

    def has_permission(self, request: Request, view: APIView) -> bool:
        """Return True when the authenticated user has ADMIN role."""
        user = request.user
        return bool(user and user.is_authenticated and user.role == UserRole.ADMIN)
