"""URL routes for reservation endpoints."""

from django.urls import path

from reservations.views import (
    AdminReservationDetailView,
    AdminReservationEndView,
    AdminReservationListView,
    ReservationEndView,
    ReservationListCreateView,
)

urlpatterns = [
    path(
        "reservations/",
        ReservationListCreateView.as_view(),
        name="reservation-list-create",
    ),
    path(
        "reservations/<int:reservation_id>/end/",
        ReservationEndView.as_view(),
        name="reservation-end",
    ),
    path(
        "admin/reservations/",
        AdminReservationListView.as_view(),
        name="admin-reservation-list",
    ),
    path(
        "admin/reservations/<int:reservation_id>/",
        AdminReservationDetailView.as_view(),
        name="admin-reservation-detail",
    ),
    path(
        "admin/reservations/<int:reservation_id>/end/",
        AdminReservationEndView.as_view(),
        name="admin-reservation-end",
    ),
]
