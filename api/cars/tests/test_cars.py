"""Tests for driver car CRUD and license-plate search endpoints."""

from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from cars.models import Car


def test_cars_require_authentication(api_client: APIClient) -> None:
    """Unauthenticated requests to driver car endpoints return 401."""
    assert api_client.get("/api/v1/cars/").status_code == status.HTTP_401_UNAUTHORIZED
    assert (
        api_client.get("/api/v1/cars/search/?license_plate=1ABC123").status_code
        == status.HTTP_401_UNAUTHORIZED
    )


def test_user_create_list_and_duplicate_plate_validation(
    user_client: APIClient,
    regular_user: User,
    other_user: User,
) -> None:
    """Authenticated user can create and list only their own cars."""
    Car.objects.create(owner=other_user, license_plate="OTHER-99", car_type="SUV")

    create_resp = user_client.post(
        "/api/v1/cars/",
        {"license_plate": " 1กก-1234 ", "car_type": "Sedan"},
        format="json",
    )
    assert create_resp.status_code == status.HTTP_201_CREATED
    created = create_resp.json()
    assert created["owner_id"] == regular_user.id
    assert created["license_plate"] == "1กก-1234"
    assert created["car_type"] == "Sedan"
    assert created["owner"]["id"] == regular_user.id
    assert created["owner"]["email"] == regular_user.email
    assert "citizen_id" not in created["owner"]

    duplicate_resp = user_client.post(
        "/api/v1/cars/",
        {"license_plate": "1กก-1234", "car_type": "Pickup"},
        format="json",
    )
    assert duplicate_resp.status_code == status.HTTP_400_BAD_REQUEST
    assert duplicate_resp.json()["error"] == "Validation failed"

    list_resp = user_client.get("/api/v1/cars/")
    assert list_resp.status_code == status.HTTP_200_OK
    cars = list_resp.json()
    assert len(cars) == 1
    assert cars[0]["id"] == created["id"]


def test_user_update_and_delete_ownership_guards(
    user_client: APIClient,
    other_user_client: APIClient,
    regular_user: User,
) -> None:
    """Owners can update/delete their own cars; non-owners get 403 and missing gets 404."""
    car = Car.objects.create(
        owner=regular_user,
        license_plate="BKK-100",
        car_type="Hatchback",
    )

    forbidden_patch = other_user_client.patch(
        f"/api/v1/cars/{car.id}/",
        {"car_type": "Truck"},
        format="json",
    )
    assert forbidden_patch.status_code == status.HTTP_403_FORBIDDEN

    forbidden_delete = other_user_client.delete(f"/api/v1/cars/{car.id}/")
    assert forbidden_delete.status_code == status.HTTP_403_FORBIDDEN

    missing_patch = user_client.patch(
        "/api/v1/cars/999999/",
        {"car_type": "Truck"},
        format="json",
    )
    assert missing_patch.status_code == status.HTTP_404_NOT_FOUND

    missing_delete = user_client.delete("/api/v1/cars/999999/")
    assert missing_delete.status_code == status.HTTP_404_NOT_FOUND

    ok_patch = user_client.patch(
        f"/api/v1/cars/{car.id}/",
        {"license_plate": "BKK-200", "car_type": "Coupe"},
        format="json",
    )
    assert ok_patch.status_code == status.HTTP_200_OK
    assert ok_patch.json()["license_plate"] == "BKK-200"
    assert ok_patch.json()["car_type"] == "Coupe"

    ok_delete = user_client.delete(f"/api/v1/cars/{car.id}/")
    assert ok_delete.status_code == status.HTTP_200_OK
    assert ok_delete.json() == {"message": "Car deleted."}
    assert not Car.objects.filter(pk=car.id).exists()


def test_car_search_by_license_plate_returns_shareable_owner(
    user_client: APIClient,
    other_user: User,
) -> None:
    """Search returns car with shareable owner profile, 404 when absent, 400 when blank."""
    car = Car.objects.create(
        owner=other_user,
        license_plate="ABC-777",
        car_type="Sedan",
    )

    missing_param = user_client.get("/api/v1/cars/search/")
    assert missing_param.status_code == status.HTTP_400_BAD_REQUEST

    blank_param = user_client.get("/api/v1/cars/search/?license_plate=%20%20")
    assert blank_param.status_code == status.HTTP_400_BAD_REQUEST

    not_found = user_client.get("/api/v1/cars/search/?license_plate=UNKNOWN-999")
    assert not_found.status_code == status.HTTP_404_NOT_FOUND
    assert not_found.json() == {"error": "Car not found."}

    found = user_client.get("/api/v1/cars/search/?license_plate=abc-777")
    assert found.status_code == status.HTTP_200_OK
    body = found.json()
    assert body == {
        "id": car.id,
        "owner_id": other_user.id,
        "license_plate": "ABC-777",
        "car_type": "Sedan",
        "owner": {
            "id": other_user.id,
            "email": other_user.email,
            "username": other_user.username,
            "firstname": other_user.firstname,
            "lastname": other_user.lastname,
            "phone_number": other_user.phone_number,
            "role": other_user.role,
        },
    }
    assert "citizen_id" not in body["owner"]
