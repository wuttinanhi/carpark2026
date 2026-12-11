import datetime
import json
import os
import pprint

import pytest
from flask import Flask
from flask.testing import FlaskClient
from flask_socketio.test_client import SocketIOTestClient

import env_wrapper
from apps import app as flask_app
from apps import socketio as socketio_app
from controllers.reservation_controller import (admin_end_reservation,
                                                create_reservation)
from database.database import database_start_migrate, get_db_connector
from entities.auth_dto import LoginDto
from entities.car import Car
from entities.chat import ChatHistoryPaginationOptions
from entities.parking_lot import ParkingLot
from entities.reservation import Reservation
from entities.user import User
from mock import mock
from pagination.pagination import PaginationOptions
from services.auth_service import AuthService
from services.car_service import CarService
from services.chat_service import ChatService
from services.jwt_service import JwtService
from services.parking_lot_service import ParkingLotService
from services.reservation_service import ReservationService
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
def app_fixture():
    flask_app.config.update({"TESTING": True, "DEBUG": True})

    # Set required environment variables for testing

    os.environ["BCRYPT_SALT"] = "test_salt_for_testing"
    os.environ["ENV"] = "test"
    os.environ["ADMIN_KEY"] = ADMIN_KEY

    yield flask_app

    # clean up / reset resources here


@pytest.fixture()
def http_client(app_fixture: Flask) -> FlaskClient:
    return app_fixture.test_client()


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
def user_2(setup_and_teardown):
    user = UserService.find_by_id(2)
    return user


@pytest.fixture(autouse=True)
def user_3(setup_and_teardown):
    user = UserService.find_by_id(3)
    return user


@pytest.fixture(autouse=True)
def user_2_jwt(user_2) -> str:
    jwt_token = JwtService.create_user_jwt_wrapper(user_2)
    return jwt_token


@pytest.fixture(autouse=True)
def user_3_jwt(user_3) -> str:
    jwt_token = JwtService.create_user_jwt_wrapper(user_3)
    return jwt_token


class TestChatHTTPController:
    def test_http_list_chat_head(self, http_client: FlaskClient, user_2_jwt):
        headers = {"Authorization": f"Bearer {user_2_jwt}"}
        res = http_client.get(
            "/chat/chat_head/list?order_by=last_update_date&sort_by=DESC",
            headers=headers,
        )

        res_json = res.get_json()

        # print("res_json[data][0]", res_json["data"][0]["target_user"])
        # print("res_json\n\n", res_json, "\n\n")

        # for x in res_json["data"]:
        #     print(json.dumps(x))

        # assert first chat head
        assert res_json["data"][0]["id"] == 6
        assert res_json["data"][0]["target_user_id"] == 4
        assert res_json["data"][0]["user_id"] == 2
        assert res_json["data"][0]["last_chat"]["from_user_id"] == 4
        assert res_json["data"][0]["last_chat"]["to_user_id"] == 2
        # assert target user info
        assert res_json["data"][0]["target_user"]["id"] == 4
        assert res_json["data"][0]["target_user"]["username"] == "charlie"
        assert res_json["data"][0]["target_user"]["email"] == "charlie@example.com"
        assert res_json["data"][0]["target_user"]["firstname"] == "Charlie"
        assert res_json["data"][0]["target_user"]["lastname"] == "Carparker"
        assert res_json["data"][0]["target_user"]["phone_number"] == "4444444444"

        # assert second chat head
        assert res_json["data"][1]["id"] == 2
        assert res_json["data"][1]["last_chat"]["from_user_id"] == 3
        assert res_json["data"][1]["last_chat"]["to_user_id"] == 2
        assert res_json["data"][1]["target_user_id"] == 3
        assert res_json["data"][1]["user_id"] == 2
        # assert target user info
        assert res_json["data"][1]["target_user"]["id"] == 3
        assert res_json["data"][1]["target_user"]["username"] == "bobbie"
        assert res_json["data"][1]["target_user"]["email"] == "bobbie@example.com"
        assert res_json["data"][1]["target_user"]["firstname"] == "Bobbie"
        assert res_json["data"][1]["target_user"]["lastname"] == "Carparker"
        assert res_json["data"][1]["target_user"]["phone_number"] == "3333333333"
