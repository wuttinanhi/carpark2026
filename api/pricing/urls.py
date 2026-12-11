"""URL routes for pricing settings endpoints."""

from django.urls import path

from pricing.views import AdminPricingSettingUpdateView, PricingSettingView

urlpatterns = [
    path("settings/pricing/", PricingSettingView.as_view(), name="pricing-settings"),
    path(
        "admin/settings/pricing/",
        AdminPricingSettingUpdateView.as_view(),
        name="admin-pricing-settings",
    ),
]
