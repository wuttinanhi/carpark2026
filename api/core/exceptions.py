"""Custom exception classes and DRF exception handler."""

from typing import Any

from rest_framework import status
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler


class DomainConflictError(APIException):
    """Exception raised when an operation violates a domain state invariant."""

    status_code = status.HTTP_409_CONFLICT
    default_detail = "Resource conflict."
    default_code = "conflict"


def _extract_error_message(data: Any) -> str:
    """Extract a single human-readable error message from DRF error payload."""
    if isinstance(data, dict):
        if "error" in data:
            return str(data["error"])
        if "detail" in data:
            return str(data["detail"])
        for value in data.values():
            return _extract_error_message(value)
    if isinstance(data, list) and data:
        return _extract_error_message(data[0])
    return str(data)


def custom_exception_handler(exc: Exception, context: dict[str, Any]) -> Response | None:
    """Format DRF and HTTP exceptions into a consistent JSON error envelope.

    Args:
        exc: Raised exception instance.
        context: DRF view/request context dictionary.
    """
    response = exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, ValidationError):
        response.data = {
            "error": "Validation failed",
            "details": response.data,
        }
        return response

    message = _extract_error_message(response.data)
    response.data = {"error": message}
    return response
