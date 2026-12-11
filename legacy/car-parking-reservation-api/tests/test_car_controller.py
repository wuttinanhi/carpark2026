import os

import pytest
from werkzeug.exceptions import Conflict, Unauthorized

import env_wrapper
import mock
import mock.mock
from apps import app as flask_app
from database.database import database_start_migrate, get_db_connector
from entities.auth_dto import LoginDto
from entities.car import Car
from entities.user import User, UserRole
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

car_license_plate = "ABC123"
car_type = "ACARTYPE"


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

    mock.mock.Mock.reset_db()

    mock.mock.Mock.setup_db()

    # mock.mock.Mock.mock_db()

    # print("SETUP DB DONE")

    yield

    # print("CLEAN DB")


@pytest.fixture(autouse=True)
def registerd_user(setup_and_teardown):
    # Register user
    user = UserService.register(
        User(
            email=email,
            password=password,
            username=username,
            firstname=firstname,
            lastname=lastname,
            phone_number=phone_number,
            citizen_id=citizen_id,
        )
    )

    return user


@pytest.fixture(autouse=True)
def login_jwt_token(registerd_user):
    jwt_token = JwtService.create_user_jwt_wrapper(registerd_user)
    return jwt_token


@pytest.fixture(autouse=True)
def added_car(registerd_user):
    added_car = CarService.create(registerd_user, "DEF123", "ADDEDCAR")
    return added_car


@pytest.fixture(autouse=True)
def admin_user(setup_and_teardown):
    admin_user = UserService.register(
        User(
            email="admin@example.com",
            password="admin-password",
            username="admin",
            firstname="Admin",
            lastname="Root",
            phone_number="1111111111",
            citizen_id="1111111111111",
        )
    )

    UserService.set_user_role(admin_user, UserRole.ADMIN)

    return admin_user


@pytest.fixture(autouse=True)
def admin_jwt_token(admin_user):
    # print("Admin user:", admin_user)
    jwt_token = JwtService.create_user_jwt_wrapper(admin_user)
    return jwt_token


class TestCarController:
    def test_user_car_add(self, client, login_jwt_token):
        car_add_json = {"license_plate": car_license_plate, "type": car_type}

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_add_response = client.post(
            "/car/add",
            json=car_add_json,
            headers=headers,
        )

        car_add_response_json = car_add_response.get_json()
        # print(car_add_response_json)

        assert car_add_response.status_code == 201

    def test_user_update_car(self, client, login_jwt_token, added_car):
        car_update_json = {
            "id": added_car.id,
            "license_plate": "XYZ789",
            "type": "NEWTYPE",
        }

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_update_response = client.patch(
            "/car/update",
            json=car_update_json,
            headers=headers,
        )

        car_update_response_json = car_update_response.get_json()

        assert car_update_response.status_code == 200
        assert car_update_response_json["message"] == "Successfully updated car."

    def test_user_remove_car(self, client, login_jwt_token, added_car):
        car_delete_json = {"id": added_car.id}

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_delete_response = client.delete(
            "/car/remove",
            json=car_delete_json,
            headers=headers,
        )

        car_delete_response_json = car_delete_response.get_json()

        assert car_delete_response.status_code == 200
        assert car_delete_response_json["message"] == "Car delete."

    def test_user_list_user_car(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_list_response = client.get(
            "/car/list",
            headers=headers,
        )

        car_list_response_json = car_list_response.get_json()
        # print(car_list_response_json)

        assert car_list_response.status_code == 200
        assert isinstance(car_list_response_json, list)
        # Should have at least one car from the fixture
        assert len(car_list_response_json) >= 1

        assert car_list_response_json == [
            {
                "id": 1,
                "license_plate": "DEF123",
                "owner_id": 1,
                "type": "ADDEDCAR",
                "user": None,
            }
        ]

    def test_user_search_car_by_license_plate(self, client, login_jwt_token, added_car):
        car_search_json = {"license_plate": added_car.license_plate}

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_search_response = client.post(
            "/car/search",
            json=car_search_json,
            headers=headers,
        )

        car_search_response_json = car_search_response.get_json()

        assert car_search_response.status_code == 200
        assert car_search_response_json["license_plate"] == added_car.license_plate
        assert "owner" in car_search_response_json

    def test_admin_pagination_car(self, client, admin_jwt_token):
        headers = {"Authorization": f"Bearer {admin_jwt_token}"}
        admin_car_list_response = client.get(
            "/car/admin/list",
            headers=headers,
        )

        admin_car_list_response_json = admin_car_list_response.get_json()
        # print(admin_car_list_response_json)

        assert admin_car_list_response.status_code == 200
        expected = {
            "current_page": 1,
            "data": [
                {
                    "id": 1,
                    "license_plate": "DEF123",
                    "owner_id": 1,
                    "type": "ADDEDCAR",
                    "user": {
                        "id": 1,
                        "email": "test@example.com",
                        "firstname": "Test",
                        "lastname": "User",
                        "phone_number": "0812345678",
                        "username": "testuser",
                        "role": "USER",
                    },
                }
            ],
            "per_page": 10,
            "total_items": 1,
            "total_page": 1,
        }
        assert admin_car_list_response_json["current_page"] == expected["current_page"]
        assert admin_car_list_response_json["data"] == expected["data"]
        assert admin_car_list_response_json["per_page"] == expected["per_page"]
        assert admin_car_list_response_json["total_items"] == expected["total_items"]
        assert admin_car_list_response_json["total_page"] == expected["total_page"]

    def test_admin_pagination_car_with_search(self, client, admin_jwt_token):
        headers = {"Authorization": f"Bearer {admin_jwt_token}"}
        admin_car_list_response = client.get(
            "/car/admin/list?search=DEF123",
            headers=headers,
        )

        admin_car_list_response_json = admin_car_list_response.get_json()
        # print(admin_car_list_response_json)

        assert admin_car_list_response.status_code == 200
        expected = {
            "current_page": 1,
            "data": [
                {
                    "id": 1,
                    "license_plate": "DEF123",
                    "owner_id": 1,
                    "type": "ADDEDCAR",
                    "user": {
                        "email": "test@example.com",
                        "firstname": "Test",
                        "id": 1,
                        "lastname": "User",
                        "phone_number": "0812345678",
                        "username": "testuser",
                        "role": "USER",
                    },
                }
            ],
            "per_page": 10,
            "total_items": 1,
            "total_page": 1,
        }
        assert admin_car_list_response_json["current_page"] == expected["current_page"]
        assert admin_car_list_response_json["per_page"] == expected["per_page"]
        assert admin_car_list_response_json["total_items"] == expected["total_items"]
        assert admin_car_list_response_json["total_page"] == expected["total_page"]
        assert admin_car_list_response_json["data"] == expected["data"]

    def test_admin_pagination_car_unauthorized(self, client):
        # Test without admin key
        admin_car_list_response = client.get("/car/admin/list")

        assert admin_car_list_response.status_code == 401

    def test_admin_pagination_car_invalid_creds(self, client):
        headers = {"Authorization": f"Bearer bad_admin_token"}
        admin_car_list_response = client.get(
            "/car/admin/list",
            headers=headers,
        )

        assert admin_car_list_response.status_code == 401

    def test_user_update_car_not_found(self, client, login_jwt_token):
        car_update_json = {
            "id": 99999,  # Non-existent car ID
            "license_plate": "XYZ789",
            "type": "NEWTYPE",
        }

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_update_response = client.patch(
            "/car/update",
            json=car_update_json,
            headers=headers,
        )

        car_update_response_json = car_update_response.get_json()

        assert car_update_response.status_code == 404
        assert car_update_response_json["error"] == "Car not found!"

    def test_user_remove_car_not_found(self, client, login_jwt_token):
        car_delete_json = {"id": 99999}  # Non-existent car ID

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_delete_response = client.delete(
            "/car/remove",
            json=car_delete_json,
            headers=headers,
        )

        car_delete_response_json = car_delete_response.get_json()

        assert car_delete_response.status_code == 404
        assert car_delete_response_json["error"] == "Car not found!"

    def test_user_search_car_not_found(self, client, login_jwt_token):
        car_search_json = {"license_plate": "NONECAR"}

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_search_response = client.post(
            "/car/search",
            json=car_search_json,
            headers=headers,
        )

        car_search_response_json = car_search_response.get_json()
        # print(car_search_response_json)

        assert car_search_response.status_code == 404
        assert car_search_response_json["error"] == "Car not found!"

    def test_user_car_add_duplicate_license_plate(
        self, client, login_jwt_token, added_car
    ):
        # Try to add a car with the same license plate
        car_add_json = {"license_plate": added_car.license_plate, "type": "DIFTYPE"}

        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        car_add_response = client.post(
            "/car/add",
            json=car_add_json,
            headers=headers,
        )

        car_add_response_json = car_add_response.get_json()

        assert car_add_response.status_code == 409
        assert car_add_response_json["error"] == "Car already registerd!"

    def test_user_car_add_unauthorized(self, client):
        car_add_json = {"license_plate": car_license_plate, "type": car_type}

        car_add_response = client.post(
            "/car/add",
            json=car_add_json,
        )

        assert car_add_response.status_code == 401

    def test_user_update_car_unauthorized(self, client, added_car):
        car_update_json = {
            "id": added_car.id,
            "license_plate": "XYZ789",
            "type": "NEWTYPE",
        }

        car_update_response = client.patch(
            "/car/update",
            json=car_update_json,
        )

        assert car_update_response.status_code == 401

    def test_user_remove_car_unauthorized(self, client, added_car):
        car_delete_json = {"id": added_car.id}

        car_delete_response = client.delete(
            "/car/remove",
            json=car_delete_json,
        )

        assert car_delete_response.status_code == 401

    def test_user_list_user_car_unauthorized(self, client):
        car_list_response = client.get("/car/list")

        assert car_list_response.status_code == 401

    def test_user_search_car_unauthorized(self, client):
        car_search_json = {"license_plate": "ABC123"}

        car_search_response = client.post(
            "/car/search",
            json=car_search_json,
        )

        assert car_search_response.status_code == 401
