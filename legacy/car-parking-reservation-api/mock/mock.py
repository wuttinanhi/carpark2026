"""
mock class
"""

from database.database import database_drop_all_tables, database_start_migrate
from mock.seed_car import seed_car
from mock.seed_chat import seed_chat
from mock.seed_parking_lot import seed_parking_lot
from mock.seed_reservation import seed_reservation
from mock.seed_user import seed_user
from services.chat_service import ChatService as _
from services.settings_service import SettingService


class Mock:
    # drop all
    @staticmethod
    def reset_db():
        try:
            database_drop_all_tables()
        except Exception as e:
            print("reset_db error", e)

    # setup database
    @staticmethod
    def setup_db():
        database_start_migrate()

    @staticmethod
    def mock_db():
        # mock setting
        SettingService.setup_default_settings()

        # mock parking lot
        seed_parking_lot()

        # mock user
        seed_user()

        # mock car
        seed_car()

        # mock reservation
        seed_reservation()

        # mock chat
        seed_chat()

        # remove database session
        # db_session.remove()

        # print("Mocking complete!")
