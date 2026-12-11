"""
auth decorator
"""

from functools import wraps

from flask import request
from werkzeug.exceptions import Unauthorized

from admin.service import AdminService
from entities.user import UserRole
from services.auth_service import AuthService


def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            auth_header = request.headers.get("Authorization")
            if auth_header is None:
                raise Unauthorized("Unauthorized!: No Authorization header")

            jwt_token = auth_header.split("Bearer ")[1]
            if jwt_token is None:
                raise Unauthorized("Unauthorized!L No token provided")

            user = AuthService.get_user_from_jwt_token(jwt_token)

            if user is None:
                raise Unauthorized("Unauthorized!: User not found by token")

            request.user = user  # type: ignore

            return f(*args, **kwargs)
        except Unauthorized as e:
            raise Unauthorized("Unauthorized!: " + str(e))

    return decorated_function


def admin_only(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            auth_header = request.headers.get("Authorization")
            if auth_header is None:
                raise Unauthorized("Unauthorized!: No Authorization header")

            jwt_token = auth_header.split("Bearer ")[1]
            if jwt_token is None:
                raise Unauthorized("Unauthorized!L No token provided")

            user = AuthService.get_user_from_jwt_token(jwt_token)

            if user is None:
                raise Unauthorized("Unauthorized!: User not found by token")

            # print("User role:", user.role)  # Debugging line
            # print("test condition:", user.role is UserRole.ADMIN)  # Debugging line

            if user.role is not UserRole.ADMIN:
                raise Unauthorized("Unauthorized!: Admins only")

            request.user = user  # type: ignore

            return f(*args, **kwargs)
        except Unauthorized as e:
            raise Unauthorized("Unauthorized!: " + str(e))

    return decorated_function
