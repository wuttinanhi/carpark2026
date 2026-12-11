from marshmallow import Schema, fields, validate

from entities.car import Car
from entities.parking_lot import ParkingLot
from entities.reservation import Reservation
from entities.user import User


class ParkingLotAddDto(Schema):
    location = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    open_status = fields.Boolean(required=True)


class ParkingLotUpdateDto(ParkingLotAddDto):
    id = fields.Int(required=True)


class ParkingLotDeleteDto(Schema):
    id = fields.Int(required=True)


class CustomAvailableParkingLot:
    parking_lot: ParkingLot
    available: bool
    reservation: Reservation | None
    car: Car | None
    user: User | None

    # parking_lot_service: ParkingLotService

    def __init__(
        self,
        parking_lot: ParkingLot,
        available: bool,
        reservation: Reservation | None,
        car: Car | None,
        user: User | None,
    ) -> None:
        self.parking_lot = parking_lot
        self.available = available
        self.reservation = reservation
        self.car = car
        self.user = user

    def json(self):
        return {
            "id": self.parking_lot.id,
            "location": self.parking_lot.location,
            "open_status": self.parking_lot.open_status,
            "available": self.available,
        }

    def json_full(self):
        # self.reservation = ParkingLotService.get_last_reservation(self.parking_lot)
        # if self.reservation is not None:
        #     self.car = ParkingLotService.get_parking_car(self.reservation)
        #     self.user = UserService.find_by_id(self.reservation.user_id)

        return {
            "id": self.parking_lot.id,
            "location": self.parking_lot.location,
            "open_status": self.parking_lot.open_status,
            "available": self.available,
            "reservation": (
                self.reservation.json() if self.reservation is not None else None
            ),
            "car": self.car.json() if self.car is not None else None,
            "user": self.user.json_shareable() if self.user is not None else None,
        }
