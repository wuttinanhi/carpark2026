"""URL routes for car management endpoints."""

from django.urls import path

from cars.views import (
    AdminCarDetailView,
    AdminCarListCreateView,
    CarDetailView,
    CarListCreateView,
    CarSearchView,
)

urlpatterns = [
    path("cars/", CarListCreateView.as_view(), name="car-list-create"),
    path("cars/search/", CarSearchView.as_view(), name="car-search"),
    path("cars/<int:car_id>/", CarDetailView.as_view(), name="car-detail"),
    path("admin/cars/", AdminCarListCreateView.as_view(), name="admin-car-list-create"),
    path("admin/cars/<int:car_id>/", AdminCarDetailView.as_view(), name="admin-car-detail"),
]
