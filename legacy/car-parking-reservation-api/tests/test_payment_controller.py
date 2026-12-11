import datetime
import json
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
from entities.user import User
from mock import mock
from pagination.pagination import PaginationOptions
from services.auth_service import AuthService
from services.car_service import CarService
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


class TestPaymentController:
    def test_user_paginate_invoice(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        resp = client.get(
            "/payment/invoice/list",
            headers=headers,
        )

        resp_json = resp.get_json()
        print("resp_json", resp_json)

        assert resp.status_code == 200

        assert resp_json["data"][0]["invoice"]["id"] == 1
        assert resp_json["data"][0]["invoice"]["charge_amount"] == 10
        assert resp_json["data"][0]["invoice"]["status"] == f"UNPAID"
        assert resp_json["data"][0]["user"]["id"] == 2

        assert resp_json["data"][1]["invoice"]["id"] == 2
        assert resp_json["data"][1]["invoice"]["charge_amount"] == 10
        assert resp_json["data"][1]["invoice"]["status"] == "UNPAID"
        assert resp_json["data"][1]["user"]["id"] == 2

        assert resp_json["data"][2]["invoice"]["id"] == 3
        assert resp_json["data"][2]["invoice"]["charge_amount"] == 10
        assert resp_json["data"][2]["invoice"]["status"] == "UNPAID"
        assert resp_json["data"][2]["user"]["id"] == 2

    def test_pay_invoice(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        req_json = {"id": 1}
        res = client.post("/payment/invoice/pay", headers=headers, json=req_json)

        res_json = res.get_json()
        # print("resp_json", resp_json)

        assert res.status_code == 200

        assert "stripe_client_secret" in res_json
        assert isinstance(res_json["stripe_client_secret"], str)
        assert res_json["stripe_client_secret"] != ""

    def test_user_pagination_invoice_desc(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        res = client.get(
            "/payment/invoice/list?order_by=id&sort_by=DESC",
            headers=headers,
        )

        res_json = res.get_json()
        # print(list_reservation_json)

        assert res.status_code == 200

        # print("===== test_user_pagination_invoice_desc res_json =====")
        # for x in res_json["data"]:
        #     print(x["invoice"]["id"], json.dumps(x), "\n")
        # print("===========================================")

        # assert invoice id 3
        assert res_json["data"][0]["invoice"]["id"] == 3
        assert res_json["data"][0]["invoice"]["charge_amount"] == 10.0
        assert isinstance(res_json["data"][0]["invoice"]["create_date"], str)
        assert res_json["data"][0]["invoice"]["description"] == "test invoice"
        assert res_json["data"][0]["invoice"]["reservation_id"] == 3
        assert res_json["data"][0]["invoice"]["status"] == "UNPAID"
        assert res_json["data"][0]["invoice"]["user_id"] == 2
        # assert user data in invoice id 3
        assert res_json["data"][0]["user"]["email"] == "adam@example.com"
        assert res_json["data"][0]["user"]["firstname"] == "Adam"
        assert res_json["data"][0]["user"]["id"] == 2
        assert res_json["data"][0]["user"]["lastname"] == "Carparker"
        assert res_json["data"][0]["user"]["phone_number"] == "2222222222"
        assert res_json["data"][0]["user"]["role"] == "USER"
        assert res_json["data"][0]["user"]["username"] == "adam"
        
        # assert invoice id 2
        assert res_json["data"][1]["invoice"]["id"] == 2
        assert res_json["data"][1]["invoice"]["charge_amount"] == 10.0
        assert isinstance(res_json["data"][1]["invoice"]["create_date"], str)
        assert res_json["data"][1]["invoice"]["description"] == "test invoice"
        assert res_json["data"][1]["invoice"]["reservation_id"] == 2
        assert res_json["data"][1]["invoice"]["status"] == "UNPAID"
        assert res_json["data"][1]["invoice"]["user_id"] == 2
        # assert user data in invoice id 2
        assert res_json["data"][1]["user"]["email"] == "adam@example.com"
        assert res_json["data"][1]["user"]["firstname"] == "Adam"
        assert res_json["data"][1]["user"]["id"] == 2
        assert res_json["data"][1]["user"]["lastname"] == "Carparker"
        assert res_json["data"][1]["user"]["phone_number"] == "2222222222"
        assert res_json["data"][1]["user"]["role"] == "USER"
        assert res_json["data"][1]["user"]["username"] == "adam"

        # assert invoice id 1
        assert res_json["data"][2]["invoice"]["id"] == 1
        assert res_json["data"][2]["invoice"]["charge_amount"] == 10.0
        assert isinstance(res_json["data"][2]["invoice"]["create_date"], str)
        assert res_json["data"][2]["invoice"]["description"] == "test invoice"
        assert res_json["data"][2]["invoice"]["reservation_id"] == 1
        assert res_json["data"][2]["invoice"]["status"] == "UNPAID"
        assert res_json["data"][2]["invoice"]["user_id"] == 2
        # assert user data in invoice id 1
        assert res_json["data"][2]["user"]["email"] == "adam@example.com"
        assert res_json["data"][2]["user"]["firstname"] == "Adam"
        assert res_json["data"][2]["user"]["id"] == 2
        assert res_json["data"][2]["user"]["lastname"] == "Carparker"
        assert res_json["data"][2]["user"]["phone_number"] == "2222222222"
        assert res_json["data"][2]["user"]["role"] == "USER"
        assert res_json["data"][2]["user"]["username"] == "adam"
