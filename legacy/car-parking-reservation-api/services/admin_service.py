"""
auth service
"""
import os

from entities.user import UserRole, User
from services import UserService


class AdminService:
    @staticmethod
    def setup_admin():
        ENV_ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL")
        ENV_ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD")

        # check if user by email exists
        admin_user = UserService.find_by_email(ENV_ADMIN_EMAIL)

        # if none create new user
        if admin_user is None:
            print("Admin user not found. creating...")

            new_admin_user = User(
                ENV_ADMIN_EMAIL,
                ENV_ADMIN_PASSWORD,
                "admin",
                "Admin",
                "Admin",
                "0123456789",
                "1234567891011",
            )

            admin_user = UserService.register(new_admin_user)

        # set role to admin
        UserService.set_user_role(admin_user, UserRole.ADMIN)

        # set password
        UserService.change_password(admin_user, ENV_ADMIN_PASSWORD)

        print("Successfully setup admin user")
