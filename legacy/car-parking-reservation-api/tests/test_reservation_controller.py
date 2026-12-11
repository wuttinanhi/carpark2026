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
    # print("SETUP DB DONE")

    yield

    # print("CLEAN DB")


@pytest.fixture(autouse=True)
def registerd_user(setup_and_teardown):
    user = UserService.find_by_id(2)

    return user


@pytest.fixture(autouse=True)
def login_jwt_token(registerd_user) -> str:
    jwt_token = JwtService.create_user_jwt_wrapper(registerd_user)

    return jwt_token


@pytest.fixture(autouse=True)
def added_car(registerd_user) -> Car:
    added_car = CarService.create(registerd_user, "DEF123", "ADDEDCAR")
    return added_car


@pytest.fixture(autouse=True)
def added_parking_lot(setup_and_teardown) -> ParkingLot:
    added_lot = ParkingLotService.create_wrapper("Lot 1", True)
    return added_lot


@pytest.fixture(autouse=True)
def closed_parking_lot(added_parking_lot) -> ParkingLot:
    lot = ParkingLotService.create_wrapper("Lot 2", False)
    return lot


@pytest.fixture(autouse=True)
def parking_user(setup_and_teardown):
    user = UserService.find_by_id(3)
    return user


@pytest.fixture(autouse=True)
def parking_user_jwt(parking_user):
    jwt_token = JwtService.create_user_jwt_wrapper(parking_user)
    return jwt_token


@pytest.fixture(autouse=True)
def parking_car(parking_user) -> Car:
    added_car = CarService.create(parking_user, "PARK123", "PARKCAR")
    return added_car


@pytest.fixture(autouse=True)
def parking_lot_for_parking(parking_car) -> ParkingLot:
    lot = ParkingLotService.create_wrapper("Lot 3", True)
    return lot


@pytest.fixture(autouse=True)
def parking_reservation(
    parking_user, parking_car, parking_lot_for_parking
) -> Reservation:
    reservation = ReservationService.create_reservation_wrapper(
        parking_user, parking_car, parking_lot_for_parking, datetime.datetime.now()
    )
    return reservation


@pytest.fixture(autouse=True)
def admin_user(setup_and_teardown):
    admin_user = UserService.find_by_email("admin@example.com")
    return admin_user


@pytest.fixture(autouse=True)
def admin_jwt_token(admin_user):
    # print("Admin user:", admin_user)
    jwt_token = JwtService.create_user_jwt_wrapper(admin_user)
    return jwt_token


class TestReservationController:
    def test_create_reservation(
        self, client, login_jwt_token, registerd_user, added_car, added_parking_lot
    ):
        create_reservation_json = {
            "car_id": added_car.id,
            "parking_lot_id": added_parking_lot.id,
        }
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        create_reservation_resp = client.post(
            "/reservation/create", headers=headers, json=create_reservation_json
        )

        create_reservation_resp_json = create_reservation_resp.get_json()
        # print(create_reservation_resp_json)

        assert create_reservation_resp.status_code == 201

        assert (
            create_reservation_resp_json["reservation"]["user_id"] == registerd_user.id
        )
        assert create_reservation_resp_json["reservation"]["car_id"] == added_car.id
        assert (
            create_reservation_resp_json["reservation"]["parking_lot_id"]
            == added_parking_lot.id
        )

    def test_end_reservation(self, client, parking_user_jwt, parking_reservation):
        create_reservation_json = {"id": parking_reservation.id}
        headers = {"Authorization": f"Bearer {parking_user_jwt}"}
        end_reservation_resp = client.delete(
            "/reservation/end", headers=headers, json=create_reservation_json
        )

        end_reservation_resp_json = end_reservation_resp.get_json()
        # print(end_reservation_resp_json)

        assert end_reservation_resp.status_code == 200

        assert "invoice" in end_reservation_resp_json

    def test_user_reservation_pagination(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        res = client.get(
            "/reservation/list",
            headers=headers,
        )

        res_json = res.get_json()
        # print(list_reservation_json)

        assert res.status_code == 200

        print("===== test_list_reservation res_json =====")
        for x in res_json["data"]:
            print(x, "\n")
        print("===========================================")

        assert res_json["data"][0]["reservation"]["id"] == 1
        assert res_json["data"][0]["reservation"]["end_time"] is not None
        assert res_json["data"][0]["user"]["id"] == 2

        assert res_json["data"][1]["reservation"]["id"] == 2
        assert res_json["data"][1]["reservation"]["end_time"] is not None
        assert res_json["data"][1]["user"]["id"] == 2

        assert res_json["data"][2]["reservation"]["id"] == 3
        assert res_json["data"][1]["reservation"]["end_time"] is not None
        assert res_json["data"][2]["user"]["id"] == 2

        assert res_json["data"][3]["reservation"]["id"] == 4
        assert res_json["data"][3]["reservation"]["end_time"] is None
        assert res_json["data"][3]["user"]["id"] == 2

    def test_admin_end_reservation(self, client, parking_reservation, admin_jwt_token):
        admin_reservation_end_json = {
            "id": parking_reservation.id,
            "create_invoice": True,
        }
        # print(admin_reservation_end_json)

        headers = {"Authorization": f"Bearer {admin_jwt_token}"}
        admin_end_reservation_resp = client.delete(
            "/reservation/admin/end", headers=headers, json=admin_reservation_end_json
        )

        assert admin_end_reservation_resp.status_code == 200

        admin_end_reservation_resp_json = admin_end_reservation_resp.get_json()
        # print(admin_end_reservation_resp_json)

        assert "invoice" in admin_end_reservation_resp_json
        assert "message" in admin_end_reservation_resp_json

        assert admin_end_reservation_resp_json["message"] == "Reservation ended."

        invoice = admin_end_reservation_resp_json["invoice"]
        assert invoice["charge_amount"] == 0
        # assert invoice["create_date"] == "Fri, 05 Sep 2025 17:59:03 GMT"
        assert invoice["description"] == ""
        assert invoice["id"] == 4
        assert invoice["reservation_id"] == 5
        assert invoice["status"] == "PAID"
        assert invoice["user_id"] == 3

    def test_user_reservation_pagination_desc(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        res = client.get(
            "/reservation/list?order_by=id&sort_by=DESC",
            headers=headers,
        )

        res_json = res.get_json()
        # print(list_reservation_json)

        assert res.status_code == 200

        # print("===== test_user_reservation_pagination_desc res_json =====")
        # for x in res_json["data"]:
        #     print(x["reservation"], "\n")
        # print("===========================================")

        assert res_json["data"][0]["reservation"]["id"] == 4
        assert res_json["data"][1]["reservation"]["id"] == 3
        assert res_json["data"][2]["reservation"]["id"] == 2
        assert res_json["data"][3]["reservation"]["id"] == 1
