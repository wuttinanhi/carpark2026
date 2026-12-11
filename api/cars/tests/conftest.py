"""Shared pytest fixtures for car endpoint tests."""

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.enums import UserRole
from accounts.models import User


@pytest.fixture
def api_client() -> APIClient:
    """Return an unauthenticated DRF test client."""
    return APIClient()


@pytest.fixture
def regular_user(db) -> User:
    """Create and return a standard USER account."""
    return User.objects.create_user(
        email="driver@example.com",
        password="Password123!",
        username="driver1",
        firstname="Somchai",
        lastname="Jaidee",
        phone_number="0812345678",
        citizen_id="1234567890123",
        role=UserRole.USER,
    )


@pytest.fixture
def other_user(db) -> User:
    """Create and return a second standard USER account."""
    return User.objects.create_user(
        email="other@example.com",
        password="Password123!",
        username="otheruser",
        firstname="Suda",
        lastname="Sawat",
        phone_number="0898765432",
        citizen_id="9876543210987",
        role=UserRole.USER,
    )


@pytest.fixture
def admin_user(db) -> User:
    """Create and return an ADMIN account."""
    return User.objects.create_superuser(
        email="admin@example.com",
        password="AdminPassword123!",
        username="adminuser",
        firstname="Admin",
        lastname="User",
        phone_number="0800000000",
        citizen_id="1111111111111",
    )


@pytest.fixture
def user_client(regular_user: User) -> APIClient:
    """Return an APIClient authenticated as regular_user."""
    client = APIClient()
    token = str(RefreshToken.for_user(regular_user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def other_user_client(other_user: User) -> APIClient:
    """Return an APIClient authenticated as other_user."""
    client = APIClient()
    token = str(RefreshToken.for_user(other_user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def admin_client(admin_user: User) -> APIClient:
    """Return an APIClient authenticated as admin_user."""
    client = APIClient()
    token = str(RefreshToken.for_user(admin_user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client
