"""URL routes for parking lot endpoints."""

from django.urls import path

from parking_lots.views import (
    AdminParkingLotDetailView,
    AdminParkingLotListCreateView,
    AvailableParkingLotListView,
)

urlpatterns = [
    path(
        "parking-lots/available/",
        AvailableParkingLotListView.as_view(),
        name="parking-lot-available-list",
    ),
    path(
        "admin/parking-lots/",
        AdminParkingLotListCreateView.as_view(),
        name="admin-parking-lot-list-create",
    ),
    path(
        "admin/parking-lots/<int:parking_lot_id>/",
        AdminParkingLotDetailView.as_view(),
        name="admin-parking-lot-detail",
    ),
]
