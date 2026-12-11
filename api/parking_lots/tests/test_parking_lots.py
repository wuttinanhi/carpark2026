"""Tests for parking lot availability and admin management endpoints."""

from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot


def test_available_parking_lots_auth_and_status_flags(
    api_client: APIClient,
    user_client: APIClient,
) -> None:
    """Authenticated users see parking lots with live available status."""
    assert (
        api_client.get("/api/v1/parking-lots/available/").status_code
        == status.HTTP_401_UNAUTHORIZED
    )

    open_lot = ParkingLot.objects.create(location="A-01", open_status=True)
    closed_lot = ParkingLot.objects.create(location="B-02", open_status=False)

    resp = user_client.get("/api/v1/parking-lots/available/")
    assert resp.status_code == status.HTTP_200_OK
    assert resp.json() == [
        {
            "id": open_lot.id,
            "location": "A-01",
            "open_status": True,
            "available": True,
        },
        {
            "id": closed_lot.id,
            "location": "B-02",
            "open_status": False,
            "available": False,
        },
    ]


def test_admin_parking_lot_role_guard_and_crud(
    user_client: APIClient,
    admin_client: APIClient,
) -> None:
    """Admin endpoints enforce ADMIN role and support create, list, update, and delete."""
    lot = ParkingLot.objects.create(location="C-01", open_status=True)

    assert user_client.get("/api/v1/admin/parking-lots/").status_code == status.HTTP_403_FORBIDDEN
    assert (
        user_client.post(
            "/api/v1/admin/parking-lots/",
            {"location": "C-02", "open_status": True},
            format="json",
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )
    assert (
        user_client.patch(
            f"/api/v1/admin/parking-lots/{lot.id}/",
            {"open_status": False},
            format="json",
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )
    assert (
        user_client.delete(f"/api/v1/admin/parking-lots/{lot.id}/").status_code
        == status.HTTP_403_FORBIDDEN
    )

    create_resp = admin_client.post(
        "/api/v1/admin/parking-lots/",
        {"location": " D-01 ", "open_status": True},
        format="json",
    )
    assert create_resp.status_code == status.HTTP_201_CREATED
    created_id = create_resp.json()["id"]
    assert create_resp.json() == {
        "id": created_id,
        "location": "D-01",
        "open_status": True,
        "available": True,
        "reservation": None,
        "car": None,
        "user": None,
    }

    list_resp = admin_client.get("/api/v1/admin/parking-lots/")
    assert list_resp.status_code == status.HTTP_200_OK
    assert len(list_resp.json()) == 2

    patch_resp = admin_client.patch(
        f"/api/v1/admin/parking-lots/{created_id}/",
        {"location": "D-02", "open_status": False},
        format="json",
    )
    assert patch_resp.status_code == status.HTTP_200_OK
    assert patch_resp.json()["location"] == "D-02"
    assert patch_resp.json()["open_status"] is False
    assert patch_resp.json()["available"] is False

    missing_patch = admin_client.patch(
        "/api/v1/admin/parking-lots/999999/",
        {"location": "X-01"},
        format="json",
    )
    assert missing_patch.status_code == status.HTTP_404_NOT_FOUND

    delete_resp = admin_client.delete(f"/api/v1/admin/parking-lots/{created_id}/")
    assert delete_resp.status_code == status.HTTP_200_OK
    assert delete_resp.json() == {"message": "Parking lot deleted."}
    assert not ParkingLot.objects.filter(pk=created_id).exists()

    missing_delete = admin_client.delete("/api/v1/admin/parking-lots/999999/")
    assert missing_delete.status_code == status.HTTP_404_NOT_FOUND


def test_occupied_parking_lot_returns_409_on_delete_and_occupancy_details(
    monkeypatch: pytest.MonkeyPatch,
    user_client: APIClient,
    admin_client: APIClient,
    regular_user: User,
) -> None:
    """Occupied lots expose occupancy details, report unavailable, and return 409 on delete."""
    lot = ParkingLot.objects.create(location="E-01", open_status=True)
    car = Car.objects.create(owner=regular_user, license_plate="OCC-123", car_type="Sedan")
    active_reservation = SimpleNamespace(
        id=42,
        user_id=regular_user.id,
        car_id=car.id,
        parking_lot_id=lot.id,
        start_time=datetime(2026, 1, 1, 10, 0, 0, tzinfo=UTC),
        end_time=None,
        car=car,
        user=regular_user,
    )

    monkeypatch.setattr(
        "parking_lots.services.parking_lot_service.get_active_reservation",
        lambda target_lot: active_reservation if target_lot.id == lot.id else None,
    )

    avail_resp = user_client.get("/api/v1/parking-lots/available/")
    assert avail_resp.status_code == status.HTTP_200_OK
    assert avail_resp.json()[0]["available"] is False

    admin_list_resp = admin_client.get("/api/v1/admin/parking-lots/")
    assert admin_list_resp.status_code == status.HTTP_200_OK
    detail = admin_list_resp.json()[0]
    assert detail["available"] is False
    assert detail["reservation"]["id"] == 42
    assert detail["reservation"]["end_time"] is None
    assert detail["car"]["id"] == car.id
    assert detail["car"]["license_plate"] == "OCC-123"
    assert detail["user"]["id"] == regular_user.id
    assert "citizen_id" not in detail["user"]

    conflict_resp = admin_client.delete(f"/api/v1/admin/parking-lots/{lot.id}/")
    assert conflict_resp.status_code == status.HTTP_409_CONFLICT
    assert conflict_resp.json() == {"error": "Parking lot is currently occupied."}
    assert ParkingLot.objects.filter(pk=lot.id).exists()
