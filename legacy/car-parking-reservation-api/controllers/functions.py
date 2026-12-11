"""
    functions wrapper
"""

from flask import request

from entities.user import User


def request_get_user() -> User:
    return request.user  # type: ignore
