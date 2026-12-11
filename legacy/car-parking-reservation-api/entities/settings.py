"""
settings model
"""

from sqlalchemy import Column, Float, Integer

from database import Base


class Setting(Base):
    __tablename__ = "settings"

    id: int = Column(Integer, primary_key=True)  # type: ignore
    charge_within_hour: float = Column(Float)  # type: ignore
    charge_more_than_a_hour: float = Column(Float)  # type: ignore
    charge_more_than_a_day: float = Column(Float)  # type: ignore

    def __init__(
        self,
        charge_within_hour: float,
        charge_more_than_a_hour: float,
        charge_more_than_a_day: float,
    ):
        self.charge_within_hour = charge_within_hour
        self.charge_more_than_a_hour = charge_more_than_a_hour
        self.charge_more_than_a_day = charge_more_than_a_day

    def __repr__(self):
        return f"<Setting id={self.id} charge_within_hour={self.charge_within_hour}> charge_more_than_a_hour={self.charge_more_than_a_hour} charge_more_than_a_day={self.charge_more_than_a_day}"

    def json(self):
        return {
            "charge_within_hour": self.charge_within_hour,
            "charge_more_than_a_hour": self.charge_more_than_a_hour,
            "charge_more_than_a_day": self.charge_more_than_a_day,
        }

    @staticmethod
    def from_row(row) -> "Setting":
        out = Setting(
            row.get("charge_within_hour"),
            row.get("charge_more_than_a_hour"),
            row.get("charge_more_than_a_day"),
        )
        out.id = row.get("id")
        return out
