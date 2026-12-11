"""Tests for registration, JWT login/refresh, password changes, and admin seeding."""

import pytest
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APIClient

from accounts.enums import UserRole
from accounts.models import User


@pytest.mark.django_db
def test_register_success(api_client: APIClient) -> None:
    """Registering with valid fields creates a USER and returns 201."""
    payload = {
        "email": "NewUser@Example.com",
        "password": "StrongPassword123",
        "username": "newuser",
        "firstname": "Alice",
        "lastname": "Park",
        "phone_number": "0811112222",
        "citizen_id": "1234567890123",
    }
    response = api_client.post("/api/v1/auth/register/", payload, format="json")

    assert response.status_code == status.HTTP_201_CREATED
    assert response.json() == {"message": "Successfully registered"}

    created = User.objects.get(email="newuser@example.com")
    assert created.role == UserRole.USER
    assert created.check_password("StrongPassword123")


@pytest.mark.django_db
def test_register_duplicate_email_or_username_returns_400(
    api_client: APIClient,
    regular_user: User,
) -> None:
    """Registering with an existing email or username fails validation cleanly."""
    payload = {
        "email": regular_user.email.upper(),
        "password": "StrongPassword123",
        "username": regular_user.username,
        "firstname": "Dup",
        "lastname": "User",
        "phone_number": "0811112222",
        "citizen_id": "1234567890123",
    }
    response = api_client.post("/api/v1/auth/register/", payload, format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    body = response.json()
    assert body["error"] == "Validation failed"
    assert "email" in body["details"]
    assert "username" in body["details"]


@pytest.mark.django_db
def test_login_success_and_refresh(api_client: APIClient, regular_user: User) -> None:
    """Valid login returns access, refresh, and full user payload; refresh issues new access."""
    login_response = api_client.post(
        "/api/v1/auth/login/",
        {"email": regular_user.email.upper(), "password": "Password123!"},
        format="json",
    )

    assert login_response.status_code == status.HTTP_200_OK
    data = login_response.json()
    assert "access" in data
    assert "refresh" in data
    assert data["user"] == {
        "id": regular_user.id,
        "email": regular_user.email,
        "username": regular_user.username,
        "firstname": regular_user.firstname,
        "lastname": regular_user.lastname,
        "phone_number": regular_user.phone_number,
        "citizen_id": regular_user.citizen_id,
        "role": UserRole.USER,
    }

    refresh_response = api_client.post(
        "/api/v1/auth/refresh/",
        {"refresh": data["refresh"]},
        format="json",
    )
    assert refresh_response.status_code == status.HTTP_200_OK
    assert "access" in refresh_response.json()


@pytest.mark.django_db
def test_login_invalid_credentials_returns_401(
    api_client: APIClient,
    regular_user: User,
) -> None:
    """Wrong password or unknown email returns 401 with consistent error message."""
    wrong_pw = api_client.post(
        "/api/v1/auth/login/",
        {"email": regular_user.email, "password": "wrong-password"},
        format="json",
    )
    assert wrong_pw.status_code == status.HTTP_401_UNAUTHORIZED
    assert wrong_pw.json() == {"error": "Invalid credentials."}

    unknown_email = api_client.post(
        "/api/v1/auth/login/",
        {"email": "missing@example.com", "password": "Password123!"},
        format="json",
    )
    assert unknown_email.status_code == status.HTTP_401_UNAUTHORIZED
    assert unknown_email.json() == {"error": "Invalid credentials."}


@pytest.mark.django_db
def test_refresh_invalid_token_returns_401(api_client: APIClient) -> None:
    """Invalid refresh token returns formatted 401 error."""
    response = api_client.post(
        "/api/v1/auth/refresh/",
        {"refresh": "not-a-valid-token"},
        format="json",
    )
    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert "error" in response.json()


def test_change_password_flow(
    api_client: APIClient,
    user_client: APIClient,
    regular_user: User,
) -> None:
    """Authenticated users can change password after verifying their current password."""
    unauth = api_client.patch(
        "/api/v1/auth/change-password/",
        {"password": "Password123!", "new_password": "NewPassword123!"},
        format="json",
    )
    assert unauth.status_code == status.HTTP_401_UNAUTHORIZED

    wrong_old = user_client.patch(
        "/api/v1/auth/change-password/",
        {"password": "WrongOldPassword", "new_password": "NewPassword123!"},
        format="json",
    )
    assert wrong_old.status_code == status.HTTP_401_UNAUTHORIZED
    assert wrong_old.json() == {"error": "Invalid password."}

    ok = user_client.patch(
        "/api/v1/auth/change-password/",
        {"password": "Password123!", "new_password": "NewPassword123!"},
        format="json",
    )
    assert ok.status_code == status.HTTP_200_OK
    assert ok.json() == {"message": "Successfully changed password."}

    regular_user.refresh_from_db()
    assert regular_user.check_password("NewPassword123!")


def test_admin_change_password_requires_admin_and_updates_target(
    user_client: APIClient,
    admin_client: APIClient,
    regular_user: User,
) -> None:
    """Only ADMIN users can reset another user's password via admin endpoint."""
    forbidden = user_client.patch(
        "/api/v1/auth/admin/change-password/",
        {"user_id": regular_user.id, "new_password": "ResetPassword123!"},
        format="json",
    )
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    missing = admin_client.patch(
        "/api/v1/auth/admin/change-password/",
        {"user_id": 999999, "new_password": "ResetPassword123!"},
        format="json",
    )
    assert missing.status_code == status.HTTP_404_NOT_FOUND
    assert missing.json() == {"error": "User not found."}

    ok = admin_client.patch(
        "/api/v1/auth/admin/change-password/",
        {"user_id": regular_user.id, "new_password": "ResetPassword123!"},
        format="json",
    )
    assert ok.status_code == status.HTTP_200_OK
    assert ok.json() == {"message": "Successfully changed user password."}

    regular_user.refresh_from_db()
    assert regular_user.check_password("ResetPassword123!")


@pytest.mark.django_db
def test_seed_admin_is_idempotent(monkeypatch: pytest.MonkeyPatch) -> None:
    """Running seed_admin creates the admin once and updates password/role on rerun."""
    monkeypatch.setenv("ADMIN_EMAIL", "seeded-admin@example.com")
    monkeypatch.setenv("ADMIN_PASSWORD", "FirstSeedPwd123")

    call_command("seed_admin")
    admin = User.objects.get(email="seeded-admin@example.com")
    assert admin.role == UserRole.ADMIN
    assert admin.is_staff is True
    assert admin.is_superuser is True
    assert admin.check_password("FirstSeedPwd123")

    monkeypatch.setenv("ADMIN_PASSWORD", "SecondSeedPwd123")
    call_command("seed_admin")
    assert User.objects.filter(email="seeded-admin@example.com").count() == 1
    admin.refresh_from_db()
    assert admin.check_password("SecondSeedPwd123")
