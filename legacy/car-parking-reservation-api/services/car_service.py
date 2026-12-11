from typing import List

import mysql
import mysql.connector
from werkzeug.exceptions import Conflict, NotFound

from database.database import get_db_connector
from entities.car import Car
from entities.car_dto import CarPaginationResult
from entities.user import User
from pagination.pagination import PaginationOptions, PaginationResult, PaginationWrapper


class CarService:
    @staticmethod
    def __insert_car(car: Car) -> Car:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                    INSERT INTO cars (owner_id, license_plate, type)
                    VALUES (%s, %s, %s)
                """
                cursor.execute(
                    sql,
                    (
                        car.owner_id,
                        car.license_plate,
                        car.type,
                    ),
                )
                conn.commit()
                car.id = cursor.lastrowid
                return car

    @staticmethod
    def create(car_owner: User, license_plate: str, type: str):
        try:
            car = Car(license_plate, car_owner.id, type)
            CarService.__insert_car(car)
            return car
        except mysql.connector.errors.IntegrityError:
            raise Conflict("Car already registerd!")

    @staticmethod
    def delete(car: Car):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "DELETE FROM cars WHERE id = %s"
                cursor.execute(sql, (car.id,))
                conn.commit()

    @staticmethod
    def find_by_license_plate(license_plate: str) -> Car | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM cars WHERE license_plate = %s"
                cursor.execute(sql, (license_plate,))
                row = cursor.fetchone()
                if row is None:
                    raise NotFound("Car not found!")
                car = Car.from_row(row)
                return car

    @staticmethod
    def get_all_car_by_user(user: User) -> List[Car]:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM cars WHERE owner_id = %s"
                cursor.execute(sql, (user.id,))
                rows = cursor.fetchall()
                cars = [Car.from_row(row) for row in rows]
                return cars

    @staticmethod
    def find_by_id(id: int) -> Car | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM cars WHERE id = %s"
                cursor.execute(sql, (id,))
                row = cursor.fetchone()
                if row is None:
                    raise NotFound("Car not found!")
                car = Car.from_row(row)
                return car

    @staticmethod
    def is_user_own_car(user: User, car: Car):
        return car.owner_id == user.id

    @staticmethod
    def is_car_parking(car: Car):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                reql = """
                    # check parking car
                    SELECT * FROM reservations
                    LEFT JOIN cars ON reservations.car_id = cars.id
                    WHERE 
                        reservations.end_time IS NULL
                        AND
                        cars.id = %s
                """

                cursor.execute(reql, (car.id,))
                row = cursor.fetchone()

                if row is None:
                    return False

                return True

    @staticmethod
    def update(car: Car):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                    UPDATE cars
                    SET license_plate = %s, type = %s
                    WHERE id = %s
                """
                cursor.execute(
                    sql,
                    (
                        car.license_plate,
                        car.type,
                        car.id,
                    ),
                )
                conn.commit()
                return car

    @staticmethod
    def paginate_car(pagination_options: PaginationOptions) -> PaginationResult[Car]:
        base_sql = """
                    SELECT cars.* FROM cars LEFT JOIN users ON cars.owner_id = users.id
                """

        # ordering
        allowed_fields = {
            "id": "cars.id",
            "owner_id": "cars.owner_id",
            "license_plate": "cars.license_plate",
            "type": "cars.type",
            "username": "users.username",
            "firstname": "users.firstname",
            "lastname": "users.lastname",
            "email": "users.email",
            "phone_number": "users.phone_number",
            "citizen_id": "users.citizen_id",
        }

        wrapper = PaginationWrapper(base_sql, Car.from_row, allowed_fields, "id")

        # search filter
        if pagination_options.search and pagination_options.search.strip() != "":
            clause = """
                    (
                        cars.id LIKE %(search)s OR
                        cars.owner_id LIKE %(search)s OR
                        cars.license_plate LIKE %(search)s OR
                        cars.type LIKE %(search)s OR

                        users.username LIKE %(search)s OR
                        users.firstname LIKE %(search)s OR
                        users.lastname LIKE %(search)s OR
                        users.email LIKE %(search)s OR
                        users.phone_number LIKE %(search)s OR
                        users.citizen_id LIKE %(search)s
                    )
                """

            search_param = f"%{pagination_options.search}%"
            wrapper.add_where(clause, {"search": search_param})

        result = wrapper.execute(pagination_options)

        return result
