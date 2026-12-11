import os

import pytest

import env_wrapper
from apps import app as flask_app
from database.database import database_start_migrate, get_db_connector
from entities.auth_dto import LoginDto
from entities.car import Car
from entities.user import User
from mock import mock
from pagination.pagination import PaginationOptions
from services.auth_service import AuthService
from services.car_service import CarService
from services.jwt_service import JwtService
from services.user_service import UserService

email = "test@example.com"
password = "testpassword123"
username = "testuser"
firstname = "Test"
lastname = "User"
phone_number = "0812345678"
citizen_id = "1234567890123"

new_password = "newpassword123"

ADMIN_KEY = "test_admin_key"


@pytest.fixture()
def app():
    flask_app.config.update(
        {
            "TESTING": True,
        }
    )

    # Set required environment variables for testing
    os.environ["BCRYPT_SALT"] = "test_salt_for_testing"
    os.environ["ENV"] = "test"
    os.environ["ADMIN_KEY"] = ADMIN_KEY

    yield flask_app

    # clean up / reset resources here


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def runner(app):
    return app.test_cli_runner()


@pytest.fixture(autouse=True)
def setup_and_teardown():
    """Clean up and setup database before each test"""

    env_wrapper.load_env()

    mock.Mock.reset_db()
    mock.Mock.setup_db()
    mock.Mock.mock_db()

    yield


@pytest.fixture(autouse=True)
def registerd_user(setup_and_teardown) -> User:
    user = UserService.find_by_id(2)
    return user


@pytest.fixture(autouse=True)
def login_jwt_token(registerd_user) -> str:
    jwt_token = JwtService.create_user_jwt_wrapper(registerd_user)
    return jwt_token


@pytest.fixture(autouse=True)
def added_car(registerd_user) -> Car:
    added_car = CarService.create(registerd_user, "DEF123", "ADDCAR")
    return added_car


class TestParkingLotController:
    def test_parking_lot_available(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        parking_lot_available_resp = client.get(
            "/parking_lot/available",
            headers=headers,
        )

        parking_lot_available_json = parking_lot_available_resp.get_json()
        # print(parking_lot_available_json)

        # for e in parking_lot_available_json:
        #     print(e)

        assert parking_lot_available_resp.status_code == 200

        assert {
            "available": False,
            "id": 1,
            "location": "Building 1 Floor 1 Lot 1",
            "open_status": True,
        } in parking_lot_available_json
