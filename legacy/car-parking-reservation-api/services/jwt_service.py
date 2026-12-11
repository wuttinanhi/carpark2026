"""
jwt wrapper module
"""

import os
from datetime import datetime, timedelta, timezone
from typing import Any, Dict

import jwt

from entities.user import User


class JwtService:
    __jwt_secret = None

    @staticmethod
    def __get_jwt_secret():
        if JwtService.__jwt_secret is None:
            JwtService.__jwt_secret = os.getenv("BCRYPT_SALT")
            # if the secret is not set, raise an error
            if JwtService.__jwt_secret is None:
                raise ValueError("BCRYPT_SALT environment variable must be set")

        return JwtService.__jwt_secret

    @staticmethod
    def encode(value: Dict[str, Any], duration: int):
        value["iat"] = datetime.now(tz=timezone.utc)
        value["exp"] = value["iat"] + timedelta(seconds=duration)
        return jwt.encode(value, JwtService.__get_jwt_secret(), "HS256")

    @staticmethod
    def validate(value: str):
        try:
            jwt.decode(value, JwtService.__get_jwt_secret(), algorithms=["HS256"])
            return True
        except:
            return False

    @staticmethod
    def decode(value: str):
        return jwt.decode(value, JwtService.__get_jwt_secret(), algorithms=["HS256"])

    @staticmethod
    def create_user_jwt_wrapper(user: User) -> str:
        jwt = {"user_id": user.id}
        token: str

        # create longer jwt token if in dev env
        if os.getenv("ENV").lower() == "production":
            token = JwtService.encode(jwt, 86400) # 1 days
        else:
            token = JwtService.encode(jwt, 86400 * 5)  # 5 days

        return token
