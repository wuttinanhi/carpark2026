from typing import Optional

from marshmallow import Schema, fields

from entities.car import Car
from entities.interface_json import Jsonable
from entities.parking_lot import ParkingLot
from entities.reservation import Reservation
from entities.user import User
from pagination.pagination import PaginationOptions


class ReservationCreateDto(Schema):
    car_id: int = fields.Int(required=True)  # type: ignore
    parking_lot_id: int = fields.Int(required=True)  # type: ignore


class ReservationEndDto(Schema):
    id: int = fields.Int(required=True)  # type: ignore


class ReservationAdminEndDto(ReservationEndDto):
    create_invoice: int = fields.Boolean(required=True)  # type: ignore


class ReservationPaginationResult(Jsonable):
    reservation: Reservation | None
    user: User | None
    car: Car | None
    parking_lot: ParkingLot | None

    def __init__(
        self,
        reservation: Reservation | None,
        user: User | None,
        car: Car | None,
        parking_lot: ParkingLot | None,
    ):
        self.reservation = reservation
        self.user = user
        self.car = car
        self.parking_lot = parking_lot

    def json(self):
        return {
            "reservation": (
                self.reservation.json() if self.reservation is not None else None
            ),
            "user": self.user.json_shareable() if self.user is not None else None,
            "car": self.car.json() if self.car is not None else None,
            "parking_lot": (
                self.parking_lot.json() if self.parking_lot is not None else None
            ),
        }

    def __repr__(self):
        return (
            f"<ReservationPaginationResult "
            + f"reservation_id={str(self.reservation.id)}, "  # type: ignore
            + f"user_id={str(self.user.id)}, "  # type: ignore
            + f"car_id={str(self.car.id)}, "  # type: ignore
            + f"parking_lot_id={str(self.parking_lot.id)} "  # type: ignore
        )


class ReservationPaginationOptions(PaginationOptions):
    user: User | None = None

    @classmethod
    def from_options(
        cls, pagination_options: PaginationOptions, with_user: Optional[User]
    ):
        out = cls(
            page=pagination_options.page,
            limit=pagination_options.limit,
            sort_by=pagination_options.sort_by,
            order_by=pagination_options.order_by,
            search=pagination_options.search,
        )
        out.user = with_user if with_user else None
        return out
