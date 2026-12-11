from sqlalchemy import Boolean, Column, Integer, String

from database import Base


class ParkingLot(Base):
    __tablename__ = "parking_lots"

    id: int = Column(Integer, primary_key=True)  # type: ignore
    location: str = Column(String(100))  # type: ignore
    open_status: bool = Column(Boolean, default=False, nullable=False)  # type: ignore

    def __init__(self, location: str, open_status: bool):
        self.location = location
        self.open_status = open_status

    def __repr__(self):
        return f"<ParkingLot {self.id}>"

    def json(self):
        return {
            "id": self.id,
            "location": self.location,
            "open_status": self.open_status,
        }

    @staticmethod
    def from_row(row) -> "ParkingLot":
        out = ParkingLot(row["location"], True if row["open_status"] == True or row["open_status"] == 1 else False)
        out.id = row["id"]
        return out
