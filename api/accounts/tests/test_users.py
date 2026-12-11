"""Tests for user profile and admin user management endpoints."""

from rest_framework import status
from rest_framework.test import APIClient

from accounts.enums import UserRole
from accounts.models import User


def test_users_me_get_and_patch(
    api_client: APIClient,
    user_client: APIClient,
    regular_user: User,
) -> None:
    """Authenticated user can read and update their own profile without escalating role."""
    unauth = api_client.get("/api/v1/users/me/")
    assert unauth.status_code == status.HTTP_401_UNAUTHORIZED

    get_resp = user_client.get("/api/v1/users/me/")
    assert get_resp.status_code == status.HTTP_200_OK
    assert get_resp.json()["citizen_id"] == regular_user.citizen_id
    assert get_resp.json()["role"] == UserRole.USER

    patch_resp = user_client.patch(
        "/api/v1/users/me/",
        {
            "firstname": "UpdatedFirst",
            "lastname": "UpdatedLast",
            "phone_number": "0899998888",
            "citizen_id": "9999999999999",
            "role": UserRole.ADMIN,
        },
        format="json",
    )
    assert patch_resp.status_code == status.HTTP_200_OK
    body = patch_resp.json()
    assert body["firstname"] == "UpdatedFirst"
    assert body["lastname"] == "UpdatedLast"
    assert body["phone_number"] == "0899998888"
    assert body["citizen_id"] == "9999999999999"
    assert body["role"] == UserRole.USER


def test_get_user_shareable_omits_citizen_id(
    user_client: APIClient,
    other_user: User,
) -> None:
    """GET /api/v1/users/<id>/ returns shareable fields without citizen_id."""
    resp = user_client.get(f"/api/v1/users/{other_user.id}/")
    assert resp.status_code == status.HTTP_200_OK
    data = resp.json()
    assert data == {
        "id": other_user.id,
        "email": other_user.email,
        "username": other_user.username,
        "firstname": other_user.firstname,
        "lastname": other_user.lastname,
        "phone_number": other_user.phone_number,
        "role": UserRole.USER,
    }
    assert "citizen_id" not in data

    not_found = user_client.get("/api/v1/users/999999/")
    assert not_found.status_code == status.HTTP_404_NOT_FOUND
    assert not_found.json() == {"error": "User not found."}


def test_admin_users_list_search_pagination_and_role_guard(
    user_client: APIClient,
    admin_client: APIClient,
    regular_user: User,
    other_user: User,
    admin_user: User,
) -> None:
    """Admin user list enforces ADMIN role, searches across profile fields, and paginates."""
    forbidden = user_client.get("/api/v1/admin/users/")
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    list_resp = admin_client.get("/api/v1/admin/users/?page=1&limit=2&order_by=id&sort_by=ASC")
    assert list_resp.status_code == status.HTTP_200_OK
    page_data = list_resp.json()
    assert page_data["current_page"] == 1
    assert page_data["per_page"] == 2
    assert page_data["total_items"] == 3
    assert page_data["total_page"] == 2
    assert len(page_data["data"]) == 2
    assert "citizen_id" in page_data["data"][0]

    search_by_citizen = admin_client.get(
        f"/api/v1/admin/users/?search={other_user.citizen_id}"
    )
    assert search_by_citizen.status_code == status.HTTP_200_OK
    search_data = search_by_citizen.json()
    assert search_data["total_items"] == 1
    assert search_data["data"][0]["id"] == other_user.id

    invalid_sort = admin_client.get("/api/v1/admin/users/?order_by=password")
    assert invalid_sort.status_code == status.HTTP_400_BAD_REQUEST
    assert invalid_sort.json()["error"] == "Validation failed"

    invalid_direction = admin_client.get("/api/v1/admin/users/?sort_by=RANDOM")
    assert invalid_direction.status_code == status.HTTP_400_BAD_REQUEST
    assert invalid_direction.json()["error"] == "Validation failed"


def test_admin_user_update(
    user_client: APIClient,
    admin_client: APIClient,
    regular_user: User,
) -> None:
    """Admin can update another user's profile fields; non-admins are forbidden."""
    forbidden = user_client.patch(
        f"/api/v1/admin/users/{regular_user.id}/",
        {"firstname": "Nope"},
        format="json",
    )
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    missing = admin_client.patch(
        "/api/v1/admin/users/999999/",
        {"firstname": "Missing"},
        format="json",
    )
    assert missing.status_code == status.HTTP_404_NOT_FOUND

    ok = admin_client.patch(
        f"/api/v1/admin/users/{regular_user.id}/",
        {
            "firstname": "AdminEdited",
            "lastname": "UserLast",
            "phone_number": "0855554444",
            "citizen_id": "5555555555555",
        },
        format="json",
    )
    assert ok.status_code == status.HTTP_200_OK
    assert ok.json()["firstname"] == "AdminEdited"
    assert ok.json()["citizen_id"] == "5555555555555"


def test_admin_user_delete_and_self_delete_guard(
    user_client: APIClient,
    admin_client: APIClient,
    regular_user: User,
    admin_user: User,
) -> None:
    """Admin can delete other users, cannot delete self, and non-admins get 403."""
    forbidden = user_client.delete(f"/api/v1/admin/users/{regular_user.id}/")
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    self_delete = admin_client.delete(f"/api/v1/admin/users/{admin_user.id}/")
    assert self_delete.status_code == status.HTTP_409_CONFLICT

    missing = admin_client.delete("/api/v1/admin/users/999999/")
    assert missing.status_code == status.HTTP_404_NOT_FOUND

    deleted = admin_client.delete(f"/api/v1/admin/users/{regular_user.id}/")
    assert deleted.status_code == status.HTTP_200_OK
    assert not User.objects.filter(pk=regular_user.id).exists()
