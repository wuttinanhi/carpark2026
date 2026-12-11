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
from util.datetime_wrapper import str_to_datetime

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


@pytest.fixture
def ws_client(app_fixture: Flask):
    return socketio_app.test_client(app_fixture)


@pytest.fixture
def ws_client_2(app_fixture: Flask):
    return socketio_app.test_client(app_fixture)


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


def websocket_login_wrapper(ws_client: SocketIOTestClient, jwt: str):
    ws_client.emit("login", {"jwt_token": jwt})
    ws_client.get_received()


class TestChatWebSocketController:
    def test_websocket(self, ws_client: SocketIOTestClient):
        # Test connection
        received = ws_client.get_received()
        assert len(received) == 0

        # ws_client.send('test')
        # rev = ws_client.get_received()get
        # print("Rev", rev)

        # ws_client.emit('login', {'jwt_token': user_2_jwt})
        # rev = ws_client.get_received()
        # print("Rev", rev)

        # Test emit/receive
        # ws_client.emit('ping', {'data': {
        #     'cmd': "ping",
        # }})
        # received = ws_client.get_received()
        # print("received", received)

    def test_websocket_login(self, ws_client: SocketIOTestClient, user_2_jwt):
        ws_client.emit("login", {"jwt_token": user_2_jwt})
        recv = ws_client.get_received()

        assert recv[0]["name"] == "login_resp"
        assert recv[0]["args"][0]["id"] == 2
        assert recv[0]["args"][0]["username"] == "adam"

    def test_websocket_on_chat_send(self, ws_client: SocketIOTestClient, user_2_jwt):
        websocket_login_wrapper(ws_client, user_2_jwt)

        ws_client.emit(
            "chat_send",
            {"jwt_token": user_2_jwt, "to_user": 3, "message": "test message"},
        )
        chat_send_result = ws_client.get_received()

        print("test_websocket_on_chat_send->chat_send_result", chat_send_result)

        assert chat_send_result[0]["name"] == "chat_receive"
        assert chat_send_result[0]["args"][0]["from_user_id"] == 2
        assert chat_send_result[0]["args"][0]["to_user_id"] == 3
        assert chat_send_result[0]["args"][0]["message"] == "test message"

        # assert chat is saved to database
        pagination_options = ChatHistoryPaginationOptions(1, 1, "DESC", "id")
        pagination_options.from_user_id = 2
        pagination_options.to_user_id = 3
        chat_history = ChatService.paginate_chat_history(pagination_options)

        assert chat_history.data[0].from_user_id == 2
        assert chat_history.data[0].to_user_id == 3
        assert chat_history.data[0].message == "test message"

    def test_websocket_user_must_recieved_message(
        self,
        ws_client: SocketIOTestClient,
        ws_client_2: SocketIOTestClient,
        user_2_jwt,
        user_3_jwt,
    ):
        websocket_login_wrapper(ws_client, user_2_jwt)
        websocket_login_wrapper(ws_client_2, user_3_jwt)

        ws_client.emit(
            "chat_send",
            {
                "jwt_token": user_2_jwt,
                "to_user": 3,
                "message": "test message from user 2",
            },
        )

        # ws_client_2 represent user 2
        user_3_chat_receive_result = ws_client_2.get_received()

        print(
            "test_websocket_user_must_recieved_message->user_3_chat_receive_result",
            user_3_chat_receive_result,
        )

        assert user_3_chat_receive_result[0]["name"] == "chat_receive"
        assert user_3_chat_receive_result[0]["args"][0]["from_user_id"] == 2
        assert user_3_chat_receive_result[0]["args"][0]["to_user_id"] == 3
        assert (
            user_3_chat_receive_result[0]["args"][0]["message"]
            == "test message from user 2"
        )

    def test_websocket_must_update_chat_head(
        self,
        ws_client: SocketIOTestClient,
        http_client: FlaskClient,
        user_2_jwt,
        user_2: User
    ):
        websocket_login_wrapper(ws_client, user_2_jwt)

        before_all_chat_heads_result = ChatService.paginate_chat_head(user_2, PaginationOptions(1, 100, "ASC", "last_update_date", ""))

        before_chat_head_1_target_user_id_3 = before_all_chat_heads_result.data[0]
        before_chat_head_2_target_user_id_4 = before_all_chat_heads_result.data[1]

        print("before_chat_head_1", before_chat_head_1_target_user_id_3)
        print("before_chat_head_2", before_chat_head_2_target_user_id_4)

        ws_client.emit(
            "chat_send",
            {"jwt_token": user_2_jwt, "to_user": 3, "message": "test message"},
        )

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
        #     # print("res_json id", x["id"], "last_update_date", x["last_update_date"])

        # assert chat head target_user_id 3 come first
        assert res_json["data"][0]["id"] == 2
        assert res_json["data"][0]["target_user_id"] == 3
        assert res_json["data"][0]["user_id"] == 2
        # assert chat head last_update_date is greater than before_chat_head_1
        chat_head_1_last_update_date = str_to_datetime(res_json["data"][0]["last_update_date"])
        print("chat_head_1_last_update_date", chat_head_1_last_update_date)
        assert chat_head_1_last_update_date > before_chat_head_1_target_user_id_3.last_update_date

        # assert chat head target_user_id 4 stay still
        assert res_json["data"][1]["id"] == 6
        assert res_json["data"][1]["target_user_id"] == 4
        assert res_json["data"][1]["user_id"] == 2
        # assert chat head last_update_date stay still
        chat_head_2_last_update_date = str_to_datetime(res_json["data"][1]["last_update_date"])
        assert before_chat_head_2_target_user_id_4.last_update_date == chat_head_2_last_update_date
