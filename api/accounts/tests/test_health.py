"""Tests for the API health check endpoint."""

from rest_framework import status
from rest_framework.test import APIClient


def test_health_check_returns_ok_without_auth(api_client: APIClient) -> None:
    """Health check endpoint is publicly accessible and returns service metadata."""
    response = api_client.get("/api/v1/health/")

    assert response.status_code == status.HTTP_200_OK
    assert response.json() == {
        "status": "ok",
        "app": "car-parking-reservation-api",
    }


def test_health_check_ignores_invalid_bearer_token(api_client: APIClient) -> None:
    """Health check succeeds even if a caller sends an expired or invalid Bearer header."""
    api_client.credentials(HTTP_AUTHORIZATION="Bearer invalid.jwt.token")
    response = api_client.get("/api/v1/health/")

    assert response.status_code == status.HTTP_200_OK
    assert response.json()["status"] == "ok"
