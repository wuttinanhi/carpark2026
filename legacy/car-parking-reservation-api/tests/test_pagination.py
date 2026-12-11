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
from entities.reservation_dto import ReservationPaginationResult
from entities.user import User
from mock import mock
from pagination.pagination import PaginationOptions, PaginationResult, PaginationWrapper
from services.auth_service import AuthService
from services.car_service import CarService
from services.jwt_service import JwtService
from services.parking_lot_service import ParkingLotService
from services.reservation_service import ReservationService
from services.user_service import UserService

car_allowed_fields = {
    "id": "cars.id",
    "owner_id": "cars.owner_id",
    "license_plate": "cars.license_plate",
    "type": "cars.type",
    "username": "users.username",
    "firstname": "users.firstname",
    "lastname": "users.lastname",
    "email": "users.email",
    "phone_number": "users.phone_number",
    "citizen_id": "users.citizen_id",
}

reservation_allowed_fields = {
    "id": "reservations.id",
    "car_id": "reservations.car_id",
    "parking_lot_id": "reservations.parking_lot_id",
    "start_time": "reservations.start_time",
    "end_time": "reservations.end_time",
    "created_at": "reservations.created_at",
    "updated_at": "reservations.updated_at",
    "username": "users.username",
    "license_plate": "cars.license_plate",
}


def mapper(row: dict) -> Car:
    return Car.from_row(row)


@pytest.fixture()
def app():
    flask_app.config.update(
        {
            "TESTING": True,
        }
    )

    # Set required environment variables for testing
    os.environ["ENV"] = "test"

    return flask_app


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture(autouse=True)
def setup_and_teardown():
    """Clean up and setup database before each test"""

    env_wrapper.load_env()

    mock.Mock.reset_db()
    mock.Mock.setup_db()
    mock.Mock.mock_db()

    yield


def test_pagination_default():
    wrapper = PaginationWrapper("SELECT * FROM cars", mapper, car_allowed_fields, "id")

    pagination_options = PaginationOptions(1, 100, "ASC", "id")
    result = wrapper.execute(pagination_options)

    # print(result)

    # for x in result.data:
    #     print(x)

    assert result.current_page == 1
    assert result.per_page == 100
    assert result.total_items == 3
    assert result.total_page == 1

    assert result.data[0].id == 1
    assert result.data[1].id == 2
    assert result.data[2].id == 3


def test_pagination_page_2():
    wrapper = PaginationWrapper("SELECT * FROM cars", mapper, car_allowed_fields, "id")

    pagination_options = PaginationOptions(2, 1, "ASC", "id")
    result = wrapper.execute(pagination_options)

    # print(result)

    # for x in result.data:
    #     print(x)

    assert result.current_page == 2
    assert result.per_page == 1
    assert result.total_items == 3
    assert result.total_page == 3

    assert result.data[0].id == 2


def test_pagination_car_order_by_desc():
    wrapper = PaginationWrapper("SELECT * FROM cars", mapper, car_allowed_fields, "id")

    pagination_options = PaginationOptions(1, 10, "DESC", "id")
    result = wrapper.execute(pagination_options)

    # print(result)

    # for x in result.data:
    #     print(x)

    assert result.data[0].id == 3
    assert result.data[1].id == 2
    assert result.data[2].id == 1


def test_pagination_reservation_order_by_desc():
    custom_allowed_fields = {
        "id": "r.id",
        "start_time": "r.start_time",
        "end_time": "r.end_time",
        "username": "u.username",
        "email": "u.email",
        "license_plate": "c.license_plate",
        "parking_lot_location": "p.location",
    }

    reservation_sql = """
            SELECT 
                r.id AS reservation_id,
                r.user_id AS reservation_user_id,
                r.car_id AS reservation_car_id,
                r.parking_lot_id AS reservation_parking_lot_id,
                r.start_time AS reservation_start_time,
                r.end_time AS reservation_end_time,

                u.id AS user_id,
                u.email AS user_email,
                u.username AS user_username,
                u.firstname AS user_firstname,
                u.lastname AS user_lastname,
                u.phone_number AS user_phone_number,
                u.citizen_id AS user_citizen_id,
                u.role AS user_role,

                c.id AS car_id,
                c.owner_id AS car_owner_id,
                c.license_plate AS car_license_plate,
                c.type AS car_type,

                p.id AS parking_lot_id,
                p.location AS parking_lot_location,
                p.open_status AS parking_lot_open_status

            FROM reservations r
            LEFT JOIN users u ON r.user_id = u.id
            LEFT JOIN cars c ON r.car_id = c.id
            LEFT JOIN parking_lots p ON r.parking_lot_id = p.id
        """

    def custom_mapper(row: dict) -> ReservationPaginationResult:
        reservation = Reservation.from_row(
            {
                "id": row["reservation_id"],
                "user_id": row["reservation_user_id"],
                "car_id": row["reservation_car_id"],
                "parking_lot_id": row["reservation_parking_lot_id"],
                "start_time": row["reservation_start_time"],
                "end_time": row["reservation_end_time"],
            }
        )

        user = None
        if "user_id" in row:
            user = User.from_row(
                {
                    "id": row["user_id"],
                    "email": row["user_email"],
                    "password": "OMITTED",
                    "username": row["user_username"],
                    "firstname": row["user_firstname"],
                    "lastname": row["user_lastname"],
                    "phone_number": row["user_phone_number"],
                    "citizen_id": row["user_citizen_id"],
                    "role": row["user_role"],
                }
            )

        car = None
        if "car_id" in row:
            car = Car.from_row(
                {
                    "id": row["car_id"],
                    "license_plate": row["car_license_plate"],
                    "owner_id": row["car_owner_id"],
                    "type": row["car_type"],
                }
            )

        parking_lot = None
        if "parking_lot_id" in row:
            parking_lot = ParkingLot.from_row(
                {
                    "id": row["parking_lot_id"],
                    "location": row["parking_lot_location"],
                    "open_status": row["parking_lot_open_status"],
                }
            )

        return ReservationPaginationResult(
            reservation=reservation,
            user=user,
            car=car,
            parking_lot=parking_lot,
        )

    wrapper = PaginationWrapper(
        reservation_sql,
        custom_mapper,
        custom_allowed_fields,
        "id",
    )

    pagination_options = PaginationOptions(1, 10, "DESC", "id")
    result: PaginationResult[ReservationPaginationResult] = wrapper.execute(
        pagination_options
    )

    # print(result)

    # for x in result.data:
    #     print(x)

    assert result.data[0].reservation is not None
    assert result.data[0].reservation.id == 4
    assert result.data[1].reservation is not None
    assert result.data[1].reservation.id == 3
    assert result.data[2].reservation is not None
    assert result.data[2].reservation.id == 2
    assert result.data[3].reservation is not None
    assert result.data[3].reservation.id == 1
