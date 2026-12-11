from typing import List

from werkzeug.exceptions import InternalServerError

from database.database import get_db_connector
from entities.car import Car
from entities.parking_lot import ParkingLot
from entities.parking_lot_dto import CustomAvailableParkingLot
from entities.reservation import Reservation
from services.user_service import UserService


class ParkingLotService:
    @staticmethod
    def __create(parking_lot: ParkingLot) -> ParkingLot:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      INSERT INTO parking_lots (location, open_status)
                      VALUES (%s, %s) \
                      """
                cursor.execute(
                    sql,
                    (
                        parking_lot.location,
                        parking_lot.open_status,
                    ),
                )
                conn.commit()

                parking_lot.id = cursor.lastrowid
                return parking_lot

    @staticmethod
    def create_wrapper(location: str, open_status=False):
        try:
            parking_lot = ParkingLot(location, open_status)
            parking_lot = ParkingLotService.__create(parking_lot)
            return parking_lot
        except Exception as err:
            print(err)
            raise InternalServerError("Something error when adding parking lot")

    @staticmethod
    def update(parking_lot: ParkingLot):
        try:
            with get_db_connector() as conn:
                with conn.cursor(dictionary=True) as cursor:
                    sql = """
                          UPDATE parking_lots
                          SET location    = %s,
                              open_status = %s
                          WHERE id = %s \
                          """
                    cursor.execute(
                        sql,
                        (
                            parking_lot.location,
                            parking_lot.open_status,
                            parking_lot.id,
                        ),
                    )
                    conn.commit()
                    return parking_lot
        except Exception as e:
            print(e)
            raise InternalServerError("Failed to update parking lot!")

    @staticmethod
    def delete(parking_lot: ParkingLot):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "DELETE FROM parking_lots WHERE id = %s"
                cursor.execute(sql, (parking_lot.id,))
                conn.commit()
                return True

    @staticmethod
    def find_by_id(id: int) -> ParkingLot | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM parking_lots WHERE id = %s"
                cursor.execute(sql, (id,))
                result = cursor.fetchone()

                if result is None:
                    # raise NotFound("Parking lot not found!")
                    return None

                parking_lot = ParkingLot.from_row(result)

                return parking_lot

    @staticmethod
    def get_all_parking_lot() -> List[ParkingLot]:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM parking_lots"
                cursor.execute(sql)
                result = cursor.fetchall()

                data = []
                for row in result:
                    parking_lot = ParkingLot.from_row(row)
                    data.append(parking_lot)

                return data

    @staticmethod
    def get_open_parking_lot() -> List[ParkingLot]:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM parking_lots WHERE open_status = TRUE"
                cursor.execute(sql)
                result = cursor.fetchall()

                data = []
                for row in result:
                    parking_lot = ParkingLot.from_row(row)
                    data.append(parking_lot)

                return data

    @staticmethod
    def is_parking_lot_available(parking_lot: ParkingLot):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      SELECT *
                      FROM (SELECT reservations.*,
                                   (
                                       CASE
                                           WHEN reservations.end_time IS NULL THEN "parking"
                                           ELSE "ended"
                                           END
                                       ) AS parking_status
                            FROM reservations) AS t1
                      WHERE t1.parking_status = "parking"
                        AND t1.parking_lot_id = %s \
                      """

                cursor.execute(sql, (parking_lot.id,))
                result = cursor.fetchall()

                return len(result) == 0

    @staticmethod
    def get_all_parking_lot_with_available_status() -> List[CustomAvailableParkingLot]:
        all_parking_lot = ParkingLotService.get_all_parking_lot()
        output = []

        for parking_lot in all_parking_lot:
            available = ParkingLotService.is_parking_lot_available(parking_lot)

            reservation = ParkingLotService.get_current_reservation_of_parking_lot(
                parking_lot
            )

            car = None
            if reservation is not None:
                car = ParkingLotService.get_parking_car(reservation)

            user = (
                UserService.find_by_id(reservation.user_id)
                if reservation is not None
                else None
            )

            new_obj = CustomAvailableParkingLot(
                parking_lot,
                available,
                reservation,
                car,
                user,
            )

            output.append(new_obj)

        return output

    @staticmethod
    def get_current_reservation_of_parking_lot(
        parking_lot: ParkingLot,
    ) -> Reservation | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      SELECT *
                      FROM reservations
                      WHERE reservations.end_time IS NULL
                        AND reservations.parking_lot_id = %s
                      ORDER BY reservations.id DESC
                      LIMIT 1 \
                      """
                cursor.execute(sql, (parking_lot.id,))
                result = cursor.fetchone()

                if result is None:
                    return None

                reservation = Reservation.from_row(result)
                return reservation

    @staticmethod
    def get_parking_car(reservation: Reservation) -> Car | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      SELECT cars.*
                      FROM cars
                               INNER JOIN users ON cars.owner_id = users.id
                      WHERE users.id = %s
                      LIMIT 1 \
                      """
                cursor.execute(sql, (reservation.user_id,))
                result = cursor.fetchone()

                if result is None:
                    # raise NotFound("Parking Car not found!")
                    return None

                car = Car.from_row(result)
                return car
