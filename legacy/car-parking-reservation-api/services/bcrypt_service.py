"""
bcrypt servicec
"""

import os

import bcrypt


class BcryptService:
    __salt_round = int(os.getenv("BCRYPT_SALT") or 10)
    __salt = bcrypt.gensalt(rounds=__salt_round)

    @staticmethod
    def hash(value: str) -> str:
        # print("__salt", BcryptService.__salt)
        encoded_value = value.encode("utf-8")
        hashed_value = bcrypt.hashpw(encoded_value, BcryptService.__salt)
        # print("hashed_value", BcryptService.__salt, hashed_value)
        return hashed_value.decode("utf-8")

    @staticmethod
    def validate(value: str, hash: str) -> bool:
        # # if isinstance(value, str):
        # v = value.encode("utf-8")
        # # if isinstance(hash, str):
        # h = hash.encode("utf-8")

        # return bcrypt.checkpw(v, h)

        # print("VALUE", value)
        # print("VALUE HASHED", BcryptService.hash(value))

        value = value.encode("utf-8")  # type: ignore
        hash = hash.encode("utf-8")  # type: ignore

        # print("HASH", hash)

        # print("hash validate", hash)

        return bcrypt.checkpw(value, hash)  # type: ignore
