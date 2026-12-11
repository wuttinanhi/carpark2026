"""Tests for pricing settings endpoints and seed_defaults command."""

import pytest
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APIClient

from pricing.models import PricingSetting


@pytest.mark.django_db
def test_get_pricing_public_returns_numeric_defaults(api_client: APIClient) -> None:
    """GET /api/v1/settings/pricing/ is public and returns numeric default rates."""
    resp = api_client.get("/api/v1/settings/pricing/")
    assert resp.status_code == status.HTTP_200_OK
    body = resp.json()
    assert body == {
        "charge_within_hour": 0.0,
        "charge_more_than_a_hour": 10.0,
        "charge_more_than_a_day": 100.0,
    }
    assert isinstance(body["charge_within_hour"], float)
    assert isinstance(body["charge_more_than_a_hour"], float)
    assert isinstance(body["charge_more_than_a_day"], float)
    assert PricingSetting.objects.count() == 1


def test_admin_update_pricing_and_validation(
    api_client: APIClient,
    user_client: APIClient,
    admin_client: APIClient,
) -> None:
    """Admin PUT updates singleton pricing; non-admins and negative inputs fail."""
    unauth = api_client.put(
        "/api/v1/admin/settings/pricing/",
        {
            "charge_within_hour": 5.0,
            "charge_more_than_a_hour": 20.0,
            "charge_more_than_a_day": 150.0,
        },
        format="json",
    )
    assert unauth.status_code == status.HTTP_401_UNAUTHORIZED

    forbidden = user_client.put(
        "/api/v1/admin/settings/pricing/",
        {
            "charge_within_hour": 5.0,
            "charge_more_than_a_hour": 20.0,
            "charge_more_than_a_day": 150.0,
        },
        format="json",
    )
    assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    negative = admin_client.put(
        "/api/v1/admin/settings/pricing/",
        {
            "charge_within_hour": -1.0,
            "charge_more_than_a_hour": 20.0,
            "charge_more_than_a_day": 150.0,
        },
        format="json",
    )
    assert negative.status_code == status.HTTP_400_BAD_REQUEST
    assert negative.json()["error"] == "Validation failed"

    updated = admin_client.put(
        "/api/v1/admin/settings/pricing/",
        {
            "charge_within_hour": 5.5,
            "charge_more_than_a_hour": 25.0,
            "charge_more_than_a_day": 200.0,
        },
        format="json",
    )
    assert updated.status_code == status.HTTP_200_OK
    updated_body = updated.json()
    assert updated_body == {
        "charge_within_hour": 5.5,
        "charge_more_than_a_hour": 25.0,
        "charge_more_than_a_day": 200.0,
    }
    assert isinstance(updated_body["charge_within_hour"], float)
    assert PricingSetting.objects.count() == 1

    fetched = api_client.get("/api/v1/settings/pricing/")
    assert fetched.status_code == status.HTTP_200_OK
    assert fetched.json() == updated_body


@pytest.mark.django_db
def test_seed_defaults_is_idempotent() -> None:
    """Running seed_defaults repeatedly keeps a single PricingSetting record."""
    call_command("seed_defaults")
    assert PricingSetting.objects.count() == 1

    setting = PricingSetting.objects.first()
    assert setting is not None
    setting.charge_more_than_a_hour = 30
    setting.save(update_fields=["charge_more_than_a_hour"])

    call_command("seed_defaults")
    assert PricingSetting.objects.count() == 1
    setting.refresh_from_db()
    assert float(setting.charge_more_than_a_hour) == 30.0
