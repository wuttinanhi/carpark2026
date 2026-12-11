"""Tests for admin car management endpoints."""

from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from cars.models import Car


def test_admin_cars_role_guard(
    user_client: APIClient,
    regular_user: User,
) -> None:
    """Non-admin users receive 403 on all admin car endpoints."""
    car = Car.objects.create(owner=regular_user, license_plate="GUARD-1", car_type="Sedan")
    assert user_client.get("/api/v1/admin/cars/").status_code == status.HTTP_403_FORBIDDEN
    assert (
        user_client.post(
            "/api/v1/admin/cars/",
            {"owner_id": regular_user.id, "license_plate": "G-2", "car_type": "SUV"},
            format="json",
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )
    assert (
        user_client.patch(
            f"/api/v1/admin/cars/{car.id}/",
            {"car_type": "Van"},
            format="json",
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )
    assert (
        user_client.delete(f"/api/v1/admin/cars/{car.id}/").status_code
        == status.HTTP_403_FORBIDDEN
    )


def test_admin_cars_list_search_and_pagination(
    admin_client: APIClient,
    regular_user: User,
    other_user: User,
) -> None:
    """Admin list paginates and searches across plate, type, and owner fields."""
    Car.objects.create(owner=regular_user, license_plate="PLATE-1", car_type="Sedan")
    Car.objects.create(owner=other_user, license_plate="PLATE-2", car_type="Pickup")

    page_resp = admin_client.get("/api/v1/admin/cars/?page=1&limit=1&order_by=id&sort_by=ASC")
    assert page_resp.status_code == status.HTTP_200_OK
    page_body = page_resp.json()
    assert page_body["total_items"] == 2
    assert page_body["total_page"] == 2
    assert len(page_body["data"]) == 1
    assert page_body["data"][0]["license_plate"] == "PLATE-1"

    for term in (
        "PLATE-2",
        "Pickup",
        other_user.email,
        other_user.username,
        other_user.firstname,
        other_user.lastname,
    ):
        search_resp = admin_client.get(f"/api/v1/admin/cars/?search={term}")
        assert search_resp.status_code == status.HTTP_200_OK
        search_body = search_resp.json()
        assert search_body["total_items"] == 1
        assert search_body["data"][0]["owner_id"] == other_user.id


def test_admin_cars_create_update_and_delete(
    admin_client: APIClient,
    regular_user: User,
    other_user: User,
) -> None:
    """Admin can create, reassign owner/update fields, and delete any car."""
    missing_owner = admin_client.post(
        "/api/v1/admin/cars/",
        {"owner_id": 999999, "license_plate": "ADM-1", "car_type": "Sedan"},
        format="json",
    )
    assert missing_owner.status_code == status.HTTP_404_NOT_FOUND

    created = admin_client.post(
        "/api/v1/admin/cars/",
        {"owner_id": regular_user.id, "license_plate": "ADM-1", "car_type": "Sedan"},
        format="json",
    )
    assert created.status_code == status.HTTP_201_CREATED
    car_id = created.json()["id"]
    assert created.json()["owner_id"] == regular_user.id

    updated = admin_client.patch(
        f"/api/v1/admin/cars/{car_id}/",
        {"owner_id": other_user.id, "license_plate": "ADM-2", "car_type": "Van"},
        format="json",
    )
    assert updated.status_code == status.HTTP_200_OK
    assert updated.json()["owner_id"] == other_user.id
    assert updated.json()["owner"]["id"] == other_user.id
    assert updated.json()["license_plate"] == "ADM-2"
    assert updated.json()["car_type"] == "Van"

    deleted = admin_client.delete(f"/api/v1/admin/cars/{car_id}/")
    assert deleted.status_code == status.HTTP_200_OK
    assert deleted.json() == {"message": "Car deleted."}
    assert not Car.objects.filter(pk=car_id).exists()
