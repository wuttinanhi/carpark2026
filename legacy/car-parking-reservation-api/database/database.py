"""
database module
"""

import os

import mysql.connector
import sqlalchemy
from MySQLdb import OperationalError
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import scoped_session, sessionmaker
from sqlalchemy.orm.query import Query
from sqlalchemy.orm.scoping import scoped_session
from sqlalchemy.orm.session import Session

from env_wrapper import load_env

load_env()

MYSQL_HOST = os.getenv("MYSQL_HOST")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_USER = os.getenv("MYSQL_USER")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE")


# print("OS ENV", os.environ)
# print("\n\n")

import sys

# if os.getenv("PYTEST_CURRENT_TEST"):

if "pytest" in sys.modules:
    # global MYSQL_HOST, MYSQL_PORT
    MYSQL_HOST = "127.0.0.1"
    MYSQL_PORT = 3307
    MYSQL_DATABASE = "appdb"
    MYSQL_USER = "dev"
    MYSQL_PASSWORD = "devpwd"

DATABASE_URI = f"mysql+mysqldb://{MYSQL_USER}:{MYSQL_PASSWORD}@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}?charset=utf8mb4"

_engine = None


def get_engine():
    global _engine
    if _engine is None:
        _engine = create_engine(DATABASE_URI, echo=False)
    return _engine


def get_db_session() -> Session:
    return scoped_session(
        sessionmaker(autocommit=False, autoflush=False, bind=get_engine())
    )  # type: ignore


class Base:
    """
    class for type hint
    """

    query: Query


Base = sqlalchemy.orm.declarative_base()  # type: ignore

Base.query = get_db_session().query_property()  # type: ignore


def database_start_migrate():
    # import all modules here that might define models so that
    # they will be registered properly on the metadata.  Otherwise
    # you will have to import them first before calling database_start_migrate()
    try:
        import entities.car
        import entities.chat
        import entities.parking_lot
        import entities.payment
        import entities.reservation
        import entities.settings
        import entities.user

        Base.metadata.create_all(bind=get_engine())  # type: ignore
    except OperationalError as e:
        print(f"Error during database_start_migrate: {e}")
    except Exception as e:
        print(f"Unexpected error during database_start_migrate: {e}")


# ___db_connector = None


def get_db_connector():
    # global ___db_connector

    # if ___db_connector is None:
    #     # Connect to server
    #     MYSQL_HOST = os.getenv("MYSQL_HOST")
    #     MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
    #     MYSQL_USER = os.getenv("MYSQL_USER")
    #     MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD")
    #     MYSQL_DATABASE = os.getenv("MYSQL_DATABASE")

    #     ___db_connector = mysql.connector.connect(
    #         host=MYSQL_HOST,
    #         port=MYSQL_PORT,
    #         user=MYSQL_USER,
    #         password=MYSQL_PASSWORD,
    #         database=MYSQL_DATABASE,
    #     )

    # return ___db_connector

    # print("DATABASE URI:", DATABASE_URI)

    conn = mysql.connector.connect(
        host=MYSQL_HOST,
        port=MYSQL_PORT,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DATABASE,
    )

    return conn


def database_check_migrate_needed():
    """
    Check database migrations needed.
    """
    try:
        conn = get_db_connector()
        cursor = conn.cursor()
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()

        if not tables:
            # print("Database is empty, running migrations...")
            # database_start_migrate()
            return True

        cursor.close()
        conn.close()
        return False

    except mysql.connector.Error as err:
        print(f"Database connection error: {err}")
        raise
    except Exception as e:
        print(f"Unexpected error while checking database: {e}")
        raise


def database_drop_all_tables():
    """
    Drop all tables in the database.
    """
    with get_db_connector() as conn:
        with conn.cursor(dictionary=True) as cursor:
            cursor.execute("SET FOREIGN_KEY_CHECKS=0")
            cursor.execute(
                "DROP TABLE `cars`, `chats`, `chat_heads`, `invoices`, `parking_lots`, `reservations`, `settings`, `users`"
            )
            cursor.execute("SET FOREIGN_KEY_CHECKS=1")
