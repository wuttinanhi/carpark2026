from sqlalchemy import Column, ForeignKey, Integer, String

from database import Base
from entities.user import User


class Car(Base):
    __tablename__ = "cars"

    id: int = Column(Integer, primary_key=True)  # type:ignore
    owner_id: int = Column(Integer(), ForeignKey("users.id"))  # type:ignore
    license_plate: str = Column(String(100), unique=True)  # type:ignore
    type: str = Column(String(100))  # type:ignore

    def __init__(self, license_plate: str, owner_id: int, type: str):
        self.owner_id = owner_id
        self.license_plate = license_plate
        self.type = type
        self.user: User | None = None

    def __repr__(self):
        return f"<Car id={self.id} owner_id={self.owner_id} license_plate={self.license_plate} type={self.type}>"

    def json(self):
        return {
            "id": self.id,
            "owner_id": self.owner_id,
            "license_plate": self.license_plate,
            "type": self.type,
            "user": self.user.json_shareable() if self.user else None,
        }

    @staticmethod
    def from_row(row) -> "Car":
        # out = Car  # type:ignore
        # for key in row.keys():
        #     setattr(out, key, row[key])
        # return out  # type:ignore

        car = Car(row["license_plate"], row["owner_id"], row["type"])
        car.id = row["id"]
        return car
