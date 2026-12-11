"""Shared pytest fixtures for payment and billing tests."""

import pytest

from accounts.enums import UserRole
from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot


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
