import datetime
import re

from sqlalchemy import Column, DateTime, ForeignKey, Integer

from database import Base


class Reservation(Base):
    __tablename__ = "reservations"

    id: int = Column(Integer, primary_key=True)  # type: ignore
    user_id: int = Column(Integer(), ForeignKey("users.id"))  # type: ignore
    car_id: int = Column(Integer(), ForeignKey("cars.id", ondelete="SET NULL"))  # type: ignore
    parking_lot_id: int = Column(Integer(), ForeignKey("parking_lots.id", ondelete="SET NULL"))  # type: ignore
    start_time: datetime.datetime = Column(DateTime, nullable=False)  # type: ignore
    end_time: datetime.datetime | None = Column(DateTime, nullable=True)  # type: ignore

    def __init__(
        self,
        user_id: int,
        car_id: int,
        parking_lot_id: int,
        start_time: datetime.datetime,
    ):
        self.user_id = user_id
        self.car_id = car_id
        self.parking_lot_id = parking_lot_id
        self.start_time = start_time
        self.end_time = None

    def __repr__(self):
        return f"<Reservation id={self.id} user_id={self.user_id} car_id={self.car_id} parking_lot_id={self.parking_lot_id} start_time={self.start_time} end_time={self.end_time}>"

    def json(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "car_id": self.car_id,
            "parking_lot_id": self.parking_lot_id,
            "start_time": self.start_time,
            "end_time": self.end_time,
        }

    @staticmethod
    def from_row(row) -> "Reservation":
        out = Reservation(
            row["user_id"],
            row["car_id"],
            row["parking_lot_id"],
            row["start_time"],
        )
        out.id = row["id"]
        out.end_time = (
            row.get("end_time")
            if "end_time" in row and row["end_time"] is not None
            else None
        )
        return out
