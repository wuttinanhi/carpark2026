import datetime
import os

import pytest

import env_wrapper
from apps import app as flask_app
from controllers.reservation_controller import admin_end_reservation, create_reservation
from database.database import database_start_migrate, get_db_connector
from entities.auth_dto import LoginDto
from entities.car import Car
from entities.parking_lot import ParkingLot
from entities.reservation import Reservation
from entities.settings import Setting
from entities.user import User
from mock import mock
from pagination.pagination import PaginationOptions
from services.auth_service import AuthService
from services.car_service import CarService
from services.jwt_service import JwtService
from services.parking_lot_service import ParkingLotService
from services.reservation_service import ReservationService
from services.settings_service import SettingService
from services.user_service import UserService

ADMIN_KEY = "test_admin_key"


@pytest.fixture()
def app():
    flask_app.config.update({"TESTING": True})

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
def registerd_user(setup_and_teardown):
    user = UserService.find_by_id(2)
    return user


@pytest.fixture(autouse=True)
def default_settings(setup_and_teardown):
    settings = SettingService.setup_default_settings()
    return settings


@pytest.fixture(autouse=True)
def login_jwt_token(registerd_user):
    jwt_token = JwtService.create_user_jwt_wrapper(registerd_user)

    return jwt_token


@pytest.fixture(autouse=True)
def admin_user(setup_and_teardown):
    admin_user = UserService.find_by_email("admin@example.com")
    return admin_user


@pytest.fixture(autouse=True)
def admin_jwt_token(admin_user):
    # print("Admin user:", admin_user)
    jwt_token = JwtService.create_user_jwt_wrapper(admin_user)
    return jwt_token


class TestSettingsController:
    def test_get_settings(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        resp = client.get(
            "/settings/get",
            headers=headers,
        )

        resp_json = resp.get_json()
        # print(resp_json)

        assert resp.status_code == 200

        assert "charge_within_hour" in resp_json
        assert resp_json["charge_within_hour"] == 0.0

        assert "charge_more_than_a_hour" in resp_json
        assert resp_json["charge_more_than_a_hour"] == 10.0

        assert "charge_more_than_a_day" in resp_json
        assert resp_json["charge_more_than_a_day"] == 100.0

    def test_admin_update_settings(self, client, admin_jwt_token):
        headers = {"Authorization": f"Bearer {admin_jwt_token}"}
        req_json = {
            "charge_more_than_a_day": 999,
            "charge_more_than_a_hour": 99,
            "charge_within_hour": 9,
        }
        resp = client.post("/settings/admin/set", headers=headers, json=req_json)

        resp_json = resp.get_json()
        # print(resp_json)

        assert resp.status_code == 200
        assert resp_json == {"message": "Setting complete."}

        new_settings = SettingService.get_settings()
        # print("new_settings", new_settings.charge_within_hour)

        assert new_settings.charge_within_hour == 9
        assert new_settings.charge_more_than_a_hour == 99
        assert new_settings.charge_more_than_a_day == 999
