"""
auth service
"""

from flask import request
from werkzeug.exceptions import Unauthorized

from services.jwt_service import JwtService
from services.user_service import UserService


class AuthService:
    @staticmethod
    def get_user_from_jwt_token(jwt_token: str):
        check = JwtService.validate(jwt_token)
        if check:
            decoded = JwtService.decode(jwt_token)
            user = UserService.find_by_id(decoded["user_id"])
            return user

        raise Unauthorized("Unauthorized!")
