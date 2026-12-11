from datetime import datetime
from typing import List

from werkzeug.exceptions import Conflict, Forbidden, NotFound

from database.database import get_db_connector
from entities.car import Car
from entities.parking_lot import ParkingLot
from entities.reservation import Reservation
from entities.reservation_dto import (
    ReservationPaginationOptions,
    ReservationPaginationResult,
)
from entities.user import User
from pagination.pagination import PaginationOptions, PaginationResult, PaginationWrapper
from services.car_service import CarService
from services.parking_lot_service import ParkingLotService
from services.user_service import UserService


class ReservationService:
    @staticmethod
    def __create_reservation(reservation: Reservation) -> Reservation:
        with get_db_connector() as connection:
            with connection.cursor(dictionary=True) as cursor:
                sql = """
                    INSERT INTO reservations (user_id, car_id, parking_lot_id, start_time)
                    VALUES (%s, %s, %s, %s)
                """

                val = (
                    reservation.user_id,
                    reservation.car_id,
                    reservation.parking_lot_id,
                    reservation.start_time,
                )

                cursor.execute(sql, val)
                connection.commit()

                reservation.id = cursor.lastrowid  # type: ignore
                return reservation

    @staticmethod
    def create_reservation_wrapper(
        user: User,
        car: Car,
        parking_lot: ParkingLot,
        start_time: datetime,
    ):
        # create reservation
        reservation = Reservation(user.id, car.id, parking_lot.id, start_time)

        try:
            # validate reservation
            # print("create_reservation_wrapper->reservation", reservation)
            ReservationService.__validate_reservation(reservation)

            # create reservation
            reservation = ReservationService.__create_reservation(reservation)

            return reservation
        except Exception as err:
            print(err)
            raise err

    @staticmethod
    def update(reservation: Reservation) -> Reservation:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                UPDATE reservations
                SET user_id = %s, car_id = %s, parking_lot_id = %s, start_time = %s, end_time = %s
                WHERE id = %s
                """

                val = (
                    reservation.user_id,
                    reservation.car_id,
                    reservation.parking_lot_id,
                    reservation.start_time,
                    reservation.end_time,
                    reservation.id,
                )

                cursor.execute(sql, val)
                conn.commit()

                return reservation

    @staticmethod
    def end_reservation(reservation: Reservation, end_time=datetime.now()) -> None:
        reservation.end_time = end_time
        ReservationService.update(reservation)

    @staticmethod
    def __validate_reservation(reservation: Reservation):
        # print("__validate_reservation->reservation", reservation)
        # print("__validate_reservation->reservation->parking_lot_id", reservation.parking_lot_id)

        # check is user valid
        user = UserService.find_by_id(reservation.user_id)
        if user is None:
            raise NotFound("User not found!")

        # check is car valid
        car = CarService.find_by_id(reservation.car_id)
        if car is None:
            raise NotFound(f"Car not found!")

        # check is user own this car
        user_own_car = car.owner_id == user.id
        if user_own_car == False:
            raise Forbidden("User not owning the car!")

        # check parking lot is valid
        parking_lot = ParkingLotService.find_by_id(reservation.parking_lot_id)
        if parking_lot is None:
            raise NotFound(f"Parking lot not found!")

        # check is parking lot available
        parking_lot_available = ParkingLotService.is_parking_lot_available(parking_lot)
        if parking_lot_available == False:
            raise Conflict(f"Parking lot #{parking_lot.id} not available!")

        # check is car already park
        is_car_parking = CarService.is_car_parking(car)
        if is_car_parking == True:
            raise Forbidden(f"Car already parking!")

        # successful validation
        return True

    @staticmethod
    def find_by_id(id: int) -> Reservation | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM reservations WHERE id = %s"
                val = (id,)
                cursor.execute(sql, val)
                result = cursor.fetchone()

                if result is None:
                    return None

                reservation = Reservation.from_row(result)
                return reservation

    @staticmethod
    def pagination_reservation(
        pagination_options: ReservationPaginationOptions,
    ) -> PaginationResult[ReservationPaginationResult]:
        base_sql = """
            SELECT 
                r.id AS reservation_id,
                r.user_id AS reservation_user_id,
                r.car_id AS reservation_car_id,
                r.parking_lot_id AS reservation_parking_lot_id,
                r.start_time AS reservation_start_time,
                r.end_time AS reservation_end_time,

                u.id AS user_id,
                u.email AS user_email,
                u.username AS user_username,
                u.firstname AS user_firstname,
                u.lastname AS user_lastname,
                u.phone_number AS user_phone_number,
                u.citizen_id AS user_citizen_id,
                u.role AS user_role,

                c.id AS car_id,
                c.owner_id AS car_owner_id,
                c.license_plate AS car_license_plate,
                c.type AS car_type,

                p.id AS parking_lot_id,
                p.location AS parking_lot_location,
                p.open_status AS parking_lot_open_status

            FROM reservations r
            LEFT JOIN users u ON r.user_id = u.id
            LEFT JOIN cars c ON r.car_id = c.id
            LEFT JOIN parking_lots p ON r.parking_lot_id = p.id
        """

        allowed_fields = {
            "id": "r.id",
            "start_time": "r.start_time",
            "end_time": "r.end_time",
            "username": "u.username",
            "email": "u.email",
            "license_plate": "c.license_plate",
            "parking_lot_location": "p.location",
        }

        # Execute with total
        def custom_mapper(row: dict) -> ReservationPaginationResult:
            reservation = Reservation.from_row(
                {
                    "id": row["reservation_id"],
                    "user_id": row["reservation_user_id"],
                    "car_id": row["reservation_car_id"],
                    "parking_lot_id": row["reservation_parking_lot_id"],
                    "start_time": row["reservation_start_time"],
                    "end_time": row["reservation_end_time"],
                }
            )

            user = None
            if "user_id" in row:
                user = User.from_row(
                    {
                        "id": row["user_id"],
                        "email": row["user_email"],
                        "password": "OMITTED",
                        "username": row["user_username"],
                        "firstname": row["user_firstname"],
                        "lastname": row["user_lastname"],
                        "phone_number": row["user_phone_number"],
                        "citizen_id": row["user_citizen_id"],
                        "role": row["user_role"],
                    }
                )

            car = None
            if "car_id" in row:
                car = Car.from_row(
                    {
                        "id": row["car_id"],
                        "license_plate": row["car_license_plate"],
                        "owner_id": row["car_owner_id"],
                        "type": row["car_type"],
                    }
                )

            parking_lot = None
            if "parking_lot_id" in row:
                parking_lot = ParkingLot.from_row(
                    {
                        "id": row["parking_lot_id"],
                        "location": row["parking_lot_location"],
                        "open_status": row["parking_lot_open_status"],
                    }
                )

            return ReservationPaginationResult(
                reservation=reservation,
                user=user,
                car=car,
                parking_lot=parking_lot,
            )

        wrapper = PaginationWrapper(base_sql, custom_mapper, allowed_fields, "id")

        # Add WHERE clause for user filter if user is set in options
        if pagination_options.user is not None:
            wrapper.add_where(
                "r.user_id = %(user_id)s", {"user_id": pagination_options.user.id}
            )

        # Add search filter
        if pagination_options.search is not None and pagination_options.search != "":
            search_clause = "(u.username LIKE %(search)s OR u.email LIKE %(search)s OR c.license_plate LIKE %(search)s OR p.location LIKE %(search)s)"
            wrapper.add_where(
                search_clause, {"search": f"%{pagination_options.search}%"}
            )

        result = wrapper.execute(pagination_options)

        return result
