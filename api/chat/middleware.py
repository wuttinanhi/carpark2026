"""ASGI middleware for authenticating WebSocket connections with SimpleJWT."""

from typing import Any
from urllib.parse import parse_qs

from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken


def _extract_token_from_scope(scope: dict[str, Any]) -> str:
    """Read the ?token= query parameter from an ASGI connection scope."""
    raw_query = scope.get("query_string", b"")
    if isinstance(raw_query, bytes):
        query_string = raw_query.decode("utf-8", errors="ignore")
    else:
        query_string = str(raw_query)

    params = parse_qs(query_string)
    token_values = params.get("token")
    if not token_values:
        return ""
    return token_values[0].strip()


@database_sync_to_async
def _get_active_user_by_id(user_id: int) -> Any:
    """Resolve an active User by primary key or return AnonymousUser."""
    user_model = get_user_model()
    user = user_model.objects.filter(pk=user_id, is_active=True).first()
    return user if user is not None else AnonymousUser()


async def _authenticate_jwt(raw_token: str) -> Any:
    """Validate a SimpleJWT AccessToken and return its active User or AnonymousUser."""
    try:
        token = AccessToken(raw_token)
        raw_user_id = token.get("user_id")
        if raw_user_id is None or isinstance(raw_user_id, bool):
            return AnonymousUser()
        user_id = int(raw_user_id)
    except (TokenError, ValueError, TypeError):
        return AnonymousUser()

    return await _get_active_user_by_id(user_id)


class JwtAuthMiddleware:
    """ASGI middleware that populates scope['user'] from ?token=<access_jwt>."""

    def __init__(self, inner: Any) -> None:
        """Store the wrapped ASGI application."""
        self.inner = inner

    async def __call__(self, scope: dict[str, Any], receive: Any, send: Any) -> Any:
        """Authenticate WebSocket connections before dispatching to the router."""
        connection_scope = dict(scope)
        raw_token = _extract_token_from_scope(connection_scope)
        if raw_token:
            connection_scope["user"] = await _authenticate_jwt(raw_token)
        else:
            connection_scope["user"] = AnonymousUser()
        return await self.inner(connection_scope, receive, send)
