"""Tests for driver-facing reservation creation, listing, and ending endpoints."""

from datetime import timedelta
from decimal import Decimal

from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import User
from cars.models import Car
from parking_lots.models import ParkingLot
from payments.enums import InvoiceStatus
from pricing.services import PricingService
from reservations.models import Reservation


def test_reservations_require_authentication(api_client: APIClient) -> None:
    """All driver reservation endpoints reject unauthenticated requests with 401."""
    assert api_client.get("/api/v1/reservations/").status_code == status.HTTP_401_UNAUTHORIZED
    assert (
        api_client.post(
            "/api/v1/reservations/",
            {"car_id": 1, "parking_lot_id": 1},
            format="json",
        ).status_code
        == status.HTTP_401_UNAUTHORIZED
    )
    assert (
        api_client.post("/api/v1/reservations/1/end/").status_code
        == status.HTTP_401_UNAUTHORIZED
    )


def test_create_reservation_validations_and_conflicts(
    user_client: APIClient,
    other_user_client: APIClient,
    regular_user: User,
    other_user: User,
) -> None:
    """Create reservation enforces ownership, lot openness, lot occupancy, and car occupancy."""
    user_car = Car.objects.create(owner=regular_user, license_plate="ABC-111", car_type="Sedan")
    second_car = Car.objects.create(owner=regular_user, license_plate="ABC-222", car_type="SUV")
    other_car = Car.objects.create(owner=other_user, license_plate="XYZ-999", car_type="Hatchback")

    open_lot = ParkingLot.objects.create(location="A-01", open_status=True)
    second_lot = ParkingLot.objects.create(location="A-02", open_status=True)
    closed_lot = ParkingLot.objects.create(location="B-01", open_status=False)

    missing_car = user_client.post(
        "/api/v1/reservations/",
        {"car_id": 999999, "parking_lot_id": open_lot.id},
        format="json",
    )
    assert missing_car.status_code == status.HTTP_404_NOT_FOUND

    wrong_owner = user_client.post(
        "/api/v1/reservations/",
        {"car_id": other_car.id, "parking_lot_id": open_lot.id},
        format="json",
    )
    assert wrong_owner.status_code == status.HTTP_403_FORBIDDEN

    missing_lot = user_client.post(
        "/api/v1/reservations/",
        {"car_id": user_car.id, "parking_lot_id": 999999},
        format="json",
    )
    assert missing_lot.status_code == status.HTTP_404_NOT_FOUND

    closed_resp = user_client.post(
        "/api/v1/reservations/",
        {"car_id": user_car.id, "parking_lot_id": closed_lot.id},
        format="json",
    )
    assert closed_resp.status_code == status.HTTP_409_CONFLICT
    assert closed_resp.json() == {"error": "Parking lot is closed."}

    created_resp = user_client.post(
        "/api/v1/reservations/",
        {"car_id": user_car.id, "parking_lot_id": open_lot.id},
        format="json",
    )
    assert created_resp.status_code == status.HTTP_201_CREATED
    created_data = created_resp.json()
    assert created_data["message"] == "Reservation created."
    assert created_data["reservation"]["user_id"] == regular_user.id
    assert created_data["reservation"]["car_id"] == user_car.id
    assert created_data["reservation"]["parking_lot_id"] == open_lot.id
    assert created_data["reservation"]["end_time"] is None

    occupied_lot_resp = other_user_client.post(
        "/api/v1/reservations/",
        {"car_id": other_car.id, "parking_lot_id": open_lot.id},
        format="json",
    )
    assert occupied_lot_resp.status_code == status.HTTP_409_CONFLICT
    assert occupied_lot_resp.json() == {"error": "Parking lot is currently occupied."}

    parked_car_resp = user_client.post(
        "/api/v1/reservations/",
        {"car_id": user_car.id, "parking_lot_id": second_lot.id},
        format="json",
    )
    assert parked_car_resp.status_code == status.HTTP_409_CONFLICT
    assert parked_car_resp.json() == {"error": "Car already has an active reservation."}

    second_car_resp = user_client.post(
        "/api/v1/reservations/",
        {"car_id": second_car.id, "parking_lot_id": second_lot.id},
        format="json",
    )
    assert second_car_resp.status_code == status.HTTP_201_CREATED


def test_list_user_reservations_paginated_and_searchable(
    user_client: APIClient,
    regular_user: User,
    other_user: User,
) -> None:
    """User reservation listing isolates owner records and supports search and pagination."""
    user_car = Car.objects.create(owner=regular_user, license_plate="1AB-4444", car_type="Sedan")
    other_car = Car.objects.create(owner=other_user, license_plate="9ZZ-9999", car_type="SUV")
    lot_alpha = ParkingLot.objects.create(location="ALPHA-01", open_status=True)
    lot_beta = ParkingLot.objects.create(location="BETA-02", open_status=True)

    now = timezone.now()
    res1 = Reservation.objects.create(
        user=regular_user,
        car=user_car,
        parking_lot=lot_alpha,
        start_time=now - timedelta(hours=3),
        end_time=now - timedelta(hours=1),
    )
    res2 = Reservation.objects.create(
        user=regular_user,
        car=user_car,
        parking_lot=lot_beta,
        start_time=now - timedelta(minutes=30),
        end_time=None,
    )
    Reservation.objects.create(
        user=other_user,
        car=other_car,
        parking_lot=lot_alpha,
        start_time=now - timedelta(hours=2),
        end_time=now - timedelta(hours=1),
    )

    resp = user_client.get("/api/v1/reservations/?page=1&limit=10")
    assert resp.status_code == status.HTTP_200_OK
    body = resp.json()
    assert body["total_items"] == 2
    assert body["current_page"] == 1
    assert body["per_page"] == 10
    assert body["total_page"] == 1
    assert [item["reservation"]["id"] for item in body["data"]] == [res2.id, res1.id]

    first_record = body["data"][0]
    assert first_record["user"]["id"] == regular_user.id
    assert "citizen_id" not in first_record["user"]
    assert first_record["car"]["license_plate"] == "1AB-4444"
    assert first_record["parking_lot"]["location"] == "BETA-02"
    assert first_record["parking_lot"]["available"] is False

    search_lot = user_client.get("/api/v1/reservations/?search=ALPHA")
    assert search_lot.status_code == status.HTTP_200_OK
    assert search_lot.json()["total_items"] == 1
    assert search_lot.json()["data"][0]["reservation"]["id"] == res1.id

    search_plate = user_client.get("/api/v1/reservations/?search=1AB-4444")
    assert search_plate.status_code == status.HTTP_200_OK
    assert search_plate.json()["total_items"] == 2


def test_end_reservation_owner_validation_billing_and_double_end_conflict(
    user_client: APIClient,
    other_user_client: APIClient,
    regular_user: User,
) -> None:
    """Ending a reservation enforces ownership, computes invoice, and blocks double-ending."""
    PricingService.update_settings(
        charge_within_hour=Decimal("0.00"),
        charge_more_than_a_hour=Decimal("20.00"),
        charge_more_than_a_day=Decimal("150.00"),
    )
    car = Car.objects.create(owner=regular_user, license_plate="END-001", car_type="Sedan")
    lot = ParkingLot.objects.create(location="C-01", open_status=True)
    reservation = Reservation.objects.create(
        user=regular_user,
        car=car,
        parking_lot=lot,
        start_time=timezone.now() - timedelta(hours=2, minutes=10),
    )

    missing_resp = user_client.post("/api/v1/reservations/999999/end/")
    assert missing_resp.status_code == status.HTTP_404_NOT_FOUND

    other_resp = other_user_client.post(f"/api/v1/reservations/{reservation.id}/end/")
    assert other_resp.status_code == status.HTTP_403_FORBIDDEN

    end_resp = user_client.post(f"/api/v1/reservations/{reservation.id}/end/")
    assert end_resp.status_code == status.HTTP_200_OK
    end_body = end_resp.json()
    assert end_body["message"] == "Reservation ended."
    invoice = end_body["invoice"]
    assert invoice["reservation_id"] == reservation.id
    assert invoice["user_id"] == regular_user.id
    assert isinstance(invoice["invoice_uuid"], str)
    assert isinstance(invoice["charge_amount"], (int, float))
    assert invoice["charge_amount"] == 40.0
    assert invoice["status"] == InvoiceStatus.UNPAID

    reservation.refresh_from_db()
    assert reservation.end_time is not None

    double_end = user_client.post(f"/api/v1/reservations/{reservation.id}/end/")
    assert double_end.status_code == status.HTTP_409_CONFLICT
    assert double_end.json() == {"error": "Reservation has already ended."}

    rebook_resp = user_client.post(
        "/api/v1/reservations/",
        {"car_id": car.id, "parking_lot_id": lot.id},
        format="json",
    )
    assert rebook_resp.status_code == status.HTTP_201_CREATED
