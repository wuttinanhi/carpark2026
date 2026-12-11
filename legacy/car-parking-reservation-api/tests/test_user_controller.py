import os

import pytest

import env_wrapper
from apps import app as flask_app
from entities.user import User, UserRole
from mock import mock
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

update_user_req = {
    "firstname": "updatefirstname",
    "lastname": "updatelastname",
    "phone_number": "0999999999",
    "citizen_id": "9999999999999",
}


@pytest.fixture()
def app():
    flask_app.config.update({"TESTING": True})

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


@pytest.fixture(autouse=True)
def register_user(setup_and_teardown) -> User:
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
def login_jwt_token(register_user) -> str:
    jwt_token = JwtService.create_user_jwt_wrapper(register_user)

    return jwt_token


class TestUserController:
    def test_user_me(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        user_me_resp = client.get(
            "/user/me",
            headers=headers,
        )

        user_me_resp_json = user_me_resp.get_json()
        # print(user_me_resp_json)

        assert user_me_resp.status_code == 200

        assert user_me_resp_json["citizen_id"] == citizen_id
        assert user_me_resp_json["email"] == email
        assert user_me_resp_json["firstname"] == firstname
        assert user_me_resp_json["id"] == 2
        assert user_me_resp_json["lastname"] == lastname
        assert user_me_resp_json["phone_number"] == phone_number
        assert user_me_resp_json["username"] == username

    def test_user_update(self, client, login_jwt_token):
        headers = {"Authorization": f"Bearer {login_jwt_token}"}
        update_user_resp = client.patch(
            "/user/update",
            headers=headers,
            json=update_user_req,
        )

        update_user_resp_json = update_user_resp.get_json()
        # print(update_user_resp_json)

        assert update_user_resp.status_code == 200

        # verify update user on server
        updated_user = UserService.find_by_email(email)

        assert updated_user.firstname == "updatefirstname"
        assert updated_user.lastname == "updatelastname"
        assert updated_user.phone_number == "0999999999"
        assert updated_user.citizen_id == "9999999999999"

    def test_admin_update_user(self, client, admin_jwt_token):
        headers = {"Authorization": f"Bearer {admin_jwt_token}"}
        update_user_resp = client.patch(
            "/user/admin/update?id=2",
            headers=headers,
            json=update_user_req,
        )

        update_user_resp_json = update_user_resp.get_json()
        # print(update_user_resp_json)

        assert update_user_resp.status_code == 200

        # verify update user on server
        updated_user = UserService.find_by_id(2)

        assert updated_user.firstname == "updatefirstname"
        assert updated_user.lastname == "updatelastname"
        assert updated_user.phone_number == "0999999999"
        assert updated_user.citizen_id == "9999999999999"
