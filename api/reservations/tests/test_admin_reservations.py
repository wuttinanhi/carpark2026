"""Tests for admin reservation endpoints and parking lot occupancy integration."""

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


def test_admin_reservations_role_guard(
    api_client: APIClient,
    user_client: APIClient,
) -> None:
    """Admin reservation endpoints reject unauthenticated (401) and non-admin (403) callers."""
    assert (
        api_client.get("/api/v1/admin/reservations/").status_code == status.HTTP_401_UNAUTHORIZED
    )
    assert (
        api_client.post("/api/v1/admin/reservations/1/end/").status_code
        == status.HTTP_401_UNAUTHORIZED
    )
    assert user_client.get("/api/v1/admin/reservations/").status_code == status.HTTP_403_FORBIDDEN
    assert (
        user_client.post("/api/v1/admin/reservations/1/end/").status_code
        == status.HTTP_403_FORBIDDEN
    )


def test_admin_reservations_list_search_and_end(
    admin_client: APIClient,
    regular_user: User,
    other_user: User,
) -> None:
    """Admins can search all reservations across user/car/lot and end any active one."""
    PricingService.update_settings(
        charge_within_hour=Decimal("0.00"),
        charge_more_than_a_hour=Decimal("10.00"),
        charge_more_than_a_day=Decimal("100.00"),
    )
    car1 = Car.objects.create(owner=regular_user, license_plate="ADM-101", car_type="Sedan")
    car2 = Car.objects.create(owner=other_user, license_plate="ADM-202", car_type="Van")
    lot1 = ParkingLot.objects.create(location="NORTH-1", open_status=True)
    lot2 = ParkingLot.objects.create(location="SOUTH-2", open_status=True)

    now = timezone.now()
    res1 = Reservation.objects.create(
        user=regular_user,
        car=car1,
        parking_lot=lot1,
        start_time=now - timedelta(minutes=20),
    )
    res2 = Reservation.objects.create(
        user=other_user,
        car=car2,
        parking_lot=lot2,
        start_time=now - timedelta(hours=25),
    )

    all_resp = admin_client.get("/api/v1/admin/reservations/?order_by=id&sort_by=ASC")
    assert all_resp.status_code == status.HTTP_200_OK
    assert all_resp.json()["total_items"] == 2
    assert [item["reservation"]["id"] for item in all_resp.json()["data"]] == [res1.id, res2.id]
    assert all(item["invoice_uuid"] is None for item in all_resp.json()["data"])

    for query, expected_id in (
        ("driver1", res1.id),
        ("other@example.com", res2.id),
        ("ADM-101", res1.id),
        ("SOUTH-2", res2.id),
    ):
        search_resp = admin_client.get(f"/api/v1/admin/reservations/?search={query}")
        assert search_resp.status_code == status.HTTP_200_OK
        assert search_resp.json()["total_items"] == 1
        assert search_resp.json()["data"][0]["reservation"]["id"] == expected_id

    end_res1 = admin_client.post(f"/api/v1/admin/reservations/{res1.id}/end/")
    assert end_res1.status_code == status.HTTP_200_OK
    assert end_res1.json()["invoice"]["charge_amount"] == 0.0
    assert end_res1.json()["invoice"]["status"] == InvoiceStatus.PAID

    end_res2 = admin_client.post(f"/api/v1/admin/reservations/{res2.id}/end/")
    assert end_res2.status_code == status.HTTP_200_OK
    assert end_res2.json()["invoice"]["charge_amount"] == 100.0
    assert end_res2.json()["invoice"]["status"] == InvoiceStatus.UNPAID

    after_end_resp = admin_client.get("/api/v1/admin/reservations/?order_by=id&sort_by=ASC")
    assert after_end_resp.status_code == status.HTTP_200_OK
    assert [item["invoice_uuid"] for item in after_end_resp.json()["data"]] == [
        end_res1.json()["invoice"]["invoice_uuid"],
        end_res2.json()["invoice"]["invoice_uuid"],
    ]

    double_end = admin_client.post(f"/api/v1/admin/reservations/{res2.id}/end/")
    assert double_end.status_code == status.HTTP_409_CONFLICT

    missing_end = admin_client.post("/api/v1/admin/reservations/999999/end/")
    assert missing_end.status_code == status.HTTP_404_NOT_FOUND


def test_parking_lot_occupancy_and_delete_integration_with_real_reservation(
    user_client: APIClient,
    admin_client: APIClient,
    regular_user: User,
) -> None:
    """Active reservations make parking lots unavailable, expose details, and block deletion."""
    car = Car.objects.create(owner=regular_user, license_plate="INT-777", car_type="Coupe")
    lot = ParkingLot.objects.create(location="INT-A1", open_status=True)

    create_resp = user_client.post(
        "/api/v1/reservations/",
        {"car_id": car.id, "parking_lot_id": lot.id},
        format="json",
    )
    assert create_resp.status_code == status.HTTP_201_CREATED
    reservation_id = create_resp.json()["reservation"]["id"]

    avail_resp = user_client.get("/api/v1/parking-lots/available/")
    assert avail_resp.status_code == status.HTTP_200_OK
    assert avail_resp.json()[0]["available"] is False

    admin_lots_resp = admin_client.get("/api/v1/admin/parking-lots/")
    assert admin_lots_resp.status_code == status.HTTP_200_OK
    lot_detail = admin_lots_resp.json()[0]
    assert lot_detail["available"] is False
    assert lot_detail["reservation"]["id"] == reservation_id
    assert lot_detail["car"]["id"] == car.id
    assert lot_detail["car"]["license_plate"] == "INT-777"
    assert lot_detail["user"]["id"] == regular_user.id
    assert "citizen_id" not in lot_detail["user"]

    delete_conflict = admin_client.delete(f"/api/v1/admin/parking-lots/{lot.id}/")
    assert delete_conflict.status_code == status.HTTP_409_CONFLICT
    assert delete_conflict.json() == {"error": "Parking lot is currently occupied."}

    end_resp = user_client.post(f"/api/v1/reservations/{reservation_id}/end/")
    assert end_resp.status_code == status.HTTP_200_OK

    avail_after = user_client.get("/api/v1/parking-lots/available/")
    assert avail_after.status_code == status.HTTP_200_OK
    assert avail_after.json()[0]["available"] is True

    admin_after = admin_client.get("/api/v1/admin/parking-lots/")
    assert admin_after.status_code == status.HTTP_200_OK
    assert admin_after.json()[0]["available"] is True
    assert admin_after.json()[0]["reservation"] is None
    assert admin_after.json()[0]["car"] is None
    assert admin_after.json()[0]["user"] is None

    delete_ok = admin_client.delete(f"/api/v1/admin/parking-lots/{lot.id}/")
    assert delete_ok.status_code == status.HTTP_200_OK

    history_resp = user_client.get("/api/v1/reservations/")
    assert history_resp.status_code == status.HTTP_200_OK
    assert history_resp.json()["data"][0]["parking_lot"] is None


def test_admin_reservation_delete(
    user_client: APIClient,
    admin_client: APIClient,
    regular_user: User,
) -> None:
    """Admin can delete reservations by ID; non-admins get 403."""
    car = Car.objects.create(owner=regular_user, license_plate="DEL-101", car_type="Sedan")
    lot = ParkingLot.objects.create(location="DEL-LOT-1", open_status=True)
    reservation = Reservation.objects.create(user=regular_user, car=car, parking_lot=lot)

    forbidden = user_client.delete(f"/api/v1/admin/reservations/{reservation.id}/")
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    missing = admin_client.delete("/api/v1/admin/reservations/999999/")
    assert missing.status_code == status.HTTP_404_NOT_FOUND

    deleted = admin_client.delete(f"/api/v1/admin/reservations/{reservation.id}/")
    assert deleted.status_code == status.HTTP_200_OK
    assert not Reservation.objects.filter(pk=reservation.id).exists()
