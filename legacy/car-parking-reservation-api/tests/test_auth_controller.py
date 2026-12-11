import os

import pytest
from werkzeug.exceptions import Conflict, Unauthorized

import env_wrapper
from apps import app as flask_app
from database.database import database_start_migrate, get_db_connector
from entities.auth_dto import LoginDto
from entities.user import User
from mock import mock
from pagination.pagination import PaginationOptions
from services.auth_service import AuthService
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
    # print("SETUP DB DONE")

    yield

    # print("CLEAN DB")


@pytest.fixture(autouse=True)
def registerd_user(setup_and_teardown) -> User:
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


def test_root_returns_app_info_json(client):
    response = client.get("/")

    assert response.status_code == 200
    data = response.get_json()
    assert isinstance(data, dict)
    assert data.get("app") == "car-parking-reservation-api"
    assert "version" in data
    assert isinstance(data["version"], str)


class TestAuthController:
    def test_login_success(self, client):
        login_request_json = {"email": email, "password": password}

        response = client.post("/auth/login", json=login_request_json)

        login_result = response.get_json()
        # print("login_result", login_result)

        assert "token" in login_result
        token = login_result["token"]

        decoded_jwt = JwtService.decode(token)
        assert "user_id" in decoded_jwt
        assert decoded_jwt["user_id"] == 1

    def test_register_success(self, client):
        register_username = "registeruser"
        register_firstname = "userfirstname"
        register_lastname = "userlastname"
        register_phonenumber = "0123456789"
        register_citizen_id = "1111111111111"

        register_email = "registeruser@example.com"
        register_password = "registerpassword"

        response = client.post(
            "/auth/register",
            json={
                "username": register_username,
                "email": register_email,
                "password": register_password,
                "firstname": register_firstname,
                "lastname": register_lastname,
                "phone_number": register_phonenumber,
                "citizen_id": register_citizen_id,
            },
        )

        register_result = response.get_json()
        # print("register_result", register_result)

        assert "message" in register_result
        assert register_result["message"] == "Successfully registered"

        assert response.status_code == 201

    def test_change_password(self, client):
        # First login to get a token
        login_request_json = {"email": email, "password": password}

        login_response = client.post("/auth/login", json=login_request_json)
        login_result = login_response.get_json()
        token = login_result["token"]

        # Change password
        change_password_request_json = {
            "password": password,
            "new_password": new_password,
        }

        headers = {"Authorization": f"Bearer {token}"}
        change_password_response = client.patch(
            "/auth/changepassword", json=change_password_request_json, headers=headers
        )

        assert change_password_response.status_code == 200
        change_password_result = change_password_response.get_json()
        assert "message" in change_password_result
        assert change_password_result["message"] == "Successfully change password."

        # Test login with old password should fail
        old_password_login_response = client.post(
            "/auth/login", json=login_request_json
        )
        assert old_password_login_response.status_code == 401

        # Test login with new password should succeed
        new_password_login_json = {"email": email, "password": new_password}

        new_password_login_response = client.post(
            "/auth/login", json=new_password_login_json
        )
        assert new_password_login_response.status_code == 200
        new_login_result = new_password_login_response.get_json()
        assert "token" in new_login_result

        # Verify the token contains the correct user_id
        decoded_jwt = JwtService.decode(new_login_result["token"])
        assert "user_id" in decoded_jwt
        assert decoded_jwt["user_id"] == 1

    def test_change_password_invalid_current_password(self, client):
        # First login to get a token
        login_request_json = {"email": email, "password": password}

        login_response = client.post("/auth/login", json=login_request_json)
        login_result = login_response.get_json()
        token = login_result["token"]

        # Try to change password with wrong current password
        change_password_request_json = {
            "password": "wrongpassword",
            "new_password": new_password,
        }

        headers = {"Authorization": f"Bearer {token}"}
        change_password_response = client.patch(
            "/auth/changepassword",
            json=change_password_request_json,
            headers=headers,
        )

        assert change_password_response.status_code == 401
        change_password_result = change_password_response.get_json()
        assert "error" in change_password_result
        assert (
            change_password_result["error"]
            == "Unauthorized!: 401 Unauthorized: Invalid password!"
        )

        # Verify the password was not actually changed by trying to login with new password
        new_password_login_json = {"email": email, "password": new_password}

        new_password_login_response = client.post(
            "/auth/login", json=new_password_login_json
        )
        assert new_password_login_response.status_code == 401

        # Verify original password still works
        original_password_login_response = client.post(
            "/auth/login", json=login_request_json
        )
        assert original_password_login_response.status_code == 200
