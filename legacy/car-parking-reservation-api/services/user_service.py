from typing import List

import mysql
import mysql.connector.errors
from werkzeug.exceptions import Conflict, InternalServerError

from database.database import get_db_connector
from entities.user import User, UserRole
from pagination.pagination import PaginationOptions, PaginationResult, PaginationWrapper
from services.bcrypt_service import BcryptService


class UserPaginationOptions(PaginationOptions):
    full_user = False

    @classmethod
    def from_options(cls, pagination_options: PaginationOptions, full_user=False):
        out = cls(
            page=pagination_options.page,
            limit=pagination_options.limit,
            sort_by=pagination_options.sort_by,
            order_by=pagination_options.order_by,
            search=pagination_options.search,
        )
        out.full_user = full_user
        return out


class UserService:
    @staticmethod
    def __insert_user(user: User):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      INSERT INTO users (email, password, username, firstname, lastname, phone_number, citizen_id, role)
                      VALUES (%s, %s, %s, %s, %s, %s, %s, %s) \
                      """

                val = (
                    user.email,
                    user.password,
                    user.username,
                    user.firstname,
                    user.lastname,
                    user.phone_number,
                    user.citizen_id,
                    str(user.role),
                )

                cursor.execute(sql, val)
                conn.commit()

                user.id = cursor.lastrowid  # type: ignore

                return user

    @staticmethod
    def __select_user_query_wrapper(where: str, params: List) -> List[User]:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM users"

                if where != "":
                    sql += " WHERE " + where

                cursor.execute(sql, tuple(params))
                rows = cursor.fetchall()

                out = []
                for row in rows:
                    out.append(User.from_row(row))

                # print("executed query:", cursor._executed)

                return out

    @staticmethod
    def register(user: User):
        try:
            hashed_password = BcryptService.hash(user.password)
            user.password = hashed_password
        except mysql.connector.errors.IntegrityError:
            raise Conflict("User already registered!")
        except Exception as e:
            print(e)
            raise InternalServerError(f"Failed to register user! {e}")

        return UserService.__insert_user(user)

    @staticmethod
    def compare_password(user: User, password: str):
        return BcryptService.validate(password, user.password)

    @staticmethod
    def login(email: str, password: str) -> bool:
        user = UserService.find_by_email(email)
        if user:
            check_pwd = UserService.compare_password(user, password)
            return check_pwd
        return False

    @staticmethod
    def find_by_email(email: str) -> User | None:
        result = UserService.__select_user_query_wrapper("email = %s", [email])
        if len(result) == 0:
            return None
        user = result[0]
        return user

    @staticmethod
    def find_by_id(user_id: int) -> User | None:
        result = UserService.__select_user_query_wrapper("id = %s", [user_id])
        if len(result) == 0:
            return None
        user = result[0]
        return user

    @staticmethod
    def update(user: User):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      UPDATE users
                      SET email        = %s,
                          username     = %s,
                          firstname    = %s,
                          lastname     = %s,
                          phone_number = %s,
                          citizen_id   = %s
                      WHERE id = %s \
                      """

                val = (
                    user.email,
                    user.username,
                    user.firstname,
                    user.lastname,
                    user.phone_number,
                    user.citizen_id,
                    user.id,
                )

                cursor.execute(sql, val)

                conn.commit()
                return user

    @staticmethod
    def _update_password(user: User, new_hashed_password: str):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      UPDATE users
                      SET password = %s
                      WHERE id = %s \
                      """

                val = (new_hashed_password, user.id)

                cursor.execute(sql, val)
                conn.commit()
                return user

    @staticmethod
    def change_password(user: User, password: str):
        try:
            new_hashed_password = BcryptService.hash(password)
            user.password = new_hashed_password
            UserService._update_password(user, new_hashed_password)
        except Exception as e:
            print(f"failed to change user password: {e}")
            raise InternalServerError("Failed to change user password!")

    @staticmethod
    def paginate_user(
            pagination_options: UserPaginationOptions,
    ) -> PaginationResult[User]:
        base_sql = "SELECT * FROM users"

        allowed_fields = {
            "id": "users.id",
            "email": "users.email",
            "username": "users.username",
            "firstname": "users.firstname",
            "lastname": "users.lastname",
            "phone_number": "users.phone_number",
            "citizen_id": "users.citizen_id",
            "role": "users.role",
        }

        wrapper: PaginationWrapper[User] = PaginationWrapper(
            base_sql, User.from_row, allowed_fields, "id"
        )

        # Add search filter
        if pagination_options.search and pagination_options.search.strip() != "":
            search_clause = """
                (
                    email LIKE %(search)s OR 
                    username LIKE %(search)s OR 
                    firstname LIKE %(search)s OR 
                    lastname LIKE %(search)s OR 
                    phone_number LIKE %(search)s OR 
                    citizen_id LIKE %(search)s OR
                    role LIKE %(search)s
                )
                """
            wrapper.add_where(
                search_clause, {"search": f"%{pagination_options.search}%"}
            )

        result = wrapper.execute(pagination_options)

        return result

    @staticmethod
    def set_user_role(user: User, role: UserRole):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      UPDATE users
                      SET role = %s
                      WHERE id = %s \
                      """

                val = (role.value, user.id)

                cursor.execute(sql, val)
                conn.commit()

                user.role = role

                return user
