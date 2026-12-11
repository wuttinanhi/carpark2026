"""Shared pytest fixtures for payment, billing, and Stripe tests."""

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.enums import UserRole
from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot


def _auth_client(user: User) -> APIClient:
    """Build an APIClient authenticated with a Bearer JWT for the given user."""
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def api_client() -> APIClient:
    """Return an unauthenticated DRF test client."""
    return APIClient()


@pytest.fixture
def driver_user(db) -> User:
    """Create and return a driver USER account."""
    return User.objects.create_user(
        email="billing_driver@example.com",
        password="Password123!",
        username="billingdriver",
        firstname="Niran",
        lastname="Sawatdee",
        phone_number="0891112222",
        citizen_id="1234567890111",
        role=UserRole.USER,
    )


@pytest.fixture
def other_user(db) -> User:
    """Create and return a second driver USER account."""
    return User.objects.create_user(
        email="other_payer@example.com",
        password="Password123!",
        username="otherpayer",
        firstname="Malee",
        lastname="Srisuk",
        phone_number="0893334444",
        citizen_id="1234567890222",
        role=UserRole.USER,
    )


@pytest.fixture
def admin_user(db) -> User:
    """Create and return an ADMIN account."""
    return User.objects.create_superuser(
        email="payment_admin@example.com",
        password="AdminPassword123!",
        username="paymentadmin",
        firstname="Admin",
        lastname="Payer",
        phone_number="0800000000",
        citizen_id="1111111111111",
    )


@pytest.fixture
def driver_client(driver_user: User) -> APIClient:
    """Return an APIClient authenticated as driver_user."""
    return _auth_client(driver_user)


@pytest.fixture
def other_client(other_user: User) -> APIClient:
    """Return an APIClient authenticated as other_user."""
    return _auth_client(other_user)


@pytest.fixture
def admin_client(admin_user: User) -> APIClient:
    """Return an APIClient authenticated as admin_user."""
    return _auth_client(admin_user)


@pytest.fixture
def driver_car(driver_user: User) -> Car:
    """Create and return a registered car owned by driver_user."""
    return Car.objects.create(
        owner=driver_user,
        license_plate="BILL-101",
        car_type="Sedan",
    )


@pytest.fixture
def sample_lot(db) -> ParkingLot:
    """Create and return an open parking lot."""
    return ParkingLot.objects.create(location="Z-01", open_status=True)
