"""
user seed
"""

from entities.user import User, UserRole
from services.user_service import UserService


def seed_user():
    # print("Mocking user...")

    admin_user = UserService.register(
        User(
            email="admin@example.com",
            password="admin-password",
            username="admin",
            firstname="Admin",
            lastname="Root",
            phone_number="1111111111",
            citizen_id="1111111111111",
        )
    )

    UserService.set_user_role(admin_user, UserRole.ADMIN)

    UserService.register(
        User(
            email="adam@example.com",
            password="adam-password",
            username="adam",
            firstname="Adam",
            lastname="Carparker",
            phone_number="2222222222",
            citizen_id="2222222222222",
        )
    )

    UserService.register(
        User(
            email="bobbie@example.com",
            password="bobbie-password",
            username="bobbie",
            firstname="Bobbie",
            lastname="Carparker",
            phone_number="3333333333",
            citizen_id="3333333333333",
        )
    )

    UserService.register(
        User(
            email="charlie@example.com",
            password="charlie-password",
            username="charlie",
            firstname="Charlie",
            lastname="Carparker",
            phone_number="4444444444",
            citizen_id="4444444444444",
        )
    )
