"""Shared pytest fixtures for chat REST and WebSocket tests."""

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
def sender_user(db) -> User:
    """Create and return the primary chat test user."""
    return User.objects.create_user(
        email="sender@example.com",
        password="Password123!",
        username="sender1",
        firstname="Arthit",
        lastname="Kla",
        phone_number="0811111111",
        citizen_id="1111111111111",
        role=UserRole.USER,
    )


@pytest.fixture
def recipient_user(db) -> User:
    """Create and return the peer chat test user."""
    return User.objects.create_user(
        email="recipient@example.com",
        password="Password123!",
        username="peer1",
        firstname="Mali",
        lastname="Sawat",
        phone_number="0822222222",
        citizen_id="2222222222222",
        role=UserRole.USER,
    )


@pytest.fixture
def third_user(db) -> User:
    """Create and return a third unrelated user."""
    return User.objects.create_user(
        email="third@example.com",
        password="Password123!",
        username="thirduser",
        firstname="Niran",
        lastname="Chai",
        phone_number="0833333333",
        citizen_id="3333333333333",
        role=UserRole.ADMIN,
    )


@pytest.fixture
def sender_client(sender_user: User) -> APIClient:
    """Return an APIClient authenticated as sender_user."""
    client = APIClient()
    token = str(RefreshToken.for_user(sender_user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client
