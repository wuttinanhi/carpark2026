"""Shared queryset pagination and sorting helper."""

from collections.abc import Sequence
from typing import Any

from django.db.models import Q, QuerySet
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.serializers import Serializer

from core.enums import SortDirection

DEFAULT_PAGE = 1
DEFAULT_LIMIT = 10
MAX_LIMIT = 100


def _parse_positive_int(raw_value: str | None, default: int) -> int:
    """Parse an integer query param, falling back to default on invalid input."""
    if raw_value is None or raw_value == "":
        return default
    try:
        return int(raw_value)
    except ValueError:
        return default


def _build_search_filter(search_term: str, search_fields: Sequence[str]) -> Q:
    """Construct a case-insensitive OR query across allowed search fields."""
    query = Q()
    for field in search_fields:
        query |= Q(**{f"{field}__icontains": search_term})
    return query


def paginate_queryset(
    queryset: QuerySet[Any],
    request: Request,
    serializer_class: type[Serializer],
    allowed_sort_fields: dict[str, str],
    default_order_by: str = "id",
    search_fields: Sequence[str] | None = None,
    default_sort_by: str = SortDirection.DESC,
) -> dict[str, Any]:
    """Paginate, sort, and optionally filter a queryset from request query params.

    Args:
        queryset: Base Django queryset to paginate.
        request: Incoming DRF request containing query parameters.
        serializer_class: DRF serializer used to serialize page items.
        allowed_sort_fields: Map of public sort field names to ORM field paths.
        default_order_by: Fallback public sort field when order_by is omitted.
        search_fields: Optional ORM fields searched via icontains when ?search= is set.
        default_sort_by: Fallback sort direction when sort_by is omitted.
    """
    params = request.query_params
    page = max(1, _parse_positive_int(params.get("page"), DEFAULT_PAGE))
    limit = max(1, min(_parse_positive_int(params.get("limit"), DEFAULT_LIMIT), MAX_LIMIT))

    order_by = params.get("order_by") or default_order_by
    if order_by not in allowed_sort_fields:
        raise ValidationError(
            {"order_by": [f"Invalid order_by field '{order_by}'."]}
        )

    raw_sort_by = (params.get("sort_by") or default_sort_by).upper()
    if raw_sort_by not in SortDirection.values:
        raise ValidationError(
            {"sort_by": ["sort_by must be either ASC or DESC."]}
        )

    search_term = (params.get("search") or "").strip()
    if search_term and search_fields:
        queryset = queryset.filter(_build_search_filter(search_term, search_fields))

    orm_field = allowed_sort_fields[order_by]
    ordering = f"-{orm_field}" if raw_sort_by == SortDirection.DESC else orm_field
    if orm_field == "id":
        queryset = queryset.order_by(ordering)
    else:
        queryset = queryset.order_by(ordering, "id")

    total_items = queryset.count()
    total_page = (total_items + limit - 1) // limit if total_items > 0 else 0
    offset = (page - 1) * limit
    items = queryset[offset : offset + limit]

    return {
        "data": serializer_class(items, many=True).data,
        "current_page": page,
        "per_page": limit,
        "total_page": total_page,
        "total_items": total_items,
    }
