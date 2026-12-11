"""
settings service
"""



from mysql import connector

from database.database import get_db_connector
from entities.settings import Setting


class SettingService:
    @staticmethod
    def __create(settings: Setting) -> Setting:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                INSERT INTO settings (charge_within_hour, charge_more_than_a_hour, charge_more_than_a_day)
                VALUES (%s, %s, %s)
                """

                val = (
                    settings.charge_within_hour,
                    settings.charge_more_than_a_hour,
                    settings.charge_more_than_a_day,
                )

                cursor.execute(sql, val)
                conn.commit()

                settings.id = cursor.lastrowid
                return settings

    @staticmethod
    def __update(settings: Setting) -> Setting:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                UPDATE settings
                SET charge_within_hour = %s,
                    charge_more_than_a_hour = %s,
                    charge_more_than_a_day = %s
                ORDER BY id ASC
                LIMIT 1
                """

                val = (
                    settings.charge_within_hour,
                    settings.charge_more_than_a_hour,
                    settings.charge_more_than_a_day,
                )

                cursor.execute(sql, val)
                conn.commit()

                return settings

    @staticmethod
    def __get_first() -> Setting | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM settings LIMIT 1"
                cursor.execute(sql)
                result = cursor.fetchone()

                if result is None:
                    return None

                setting = Setting.from_row(result)
                return setting

    @staticmethod
    def set_settings(settings: Setting):
        try:
            if SettingService.__get_first() is None:
                settings = SettingService.__create(settings)
            else:
                settings = SettingService.__update(settings)
            return settings
        except Exception as err:
            print(err)
            raise err

    @staticmethod
    def get_settings() -> Setting:
        settings = SettingService.__get_first()
        if settings is None:
            settings = SettingService.setup_default_settings()
        return settings

    @staticmethod
    def setup_default_settings() -> Setting:
        try:
            setting = Setting(0.0, 10.0, 100.0)
            SettingService.set_settings(setting)
        except Exception as err:
            raise Exception("Failed to create default app settings!", err)
