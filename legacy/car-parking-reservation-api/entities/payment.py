import enum
from datetime import datetime
from typing import Any, Optional

from sqlalchemy import Column, DateTime, Enum, Float, ForeignKey, Integer, String

from database import Base
from entities.user import User
from pagination.pagination import PaginationOptions


class InvoiceStatus(enum.Enum):
    UNPAID = "UNPAID"
    PAID = "PAID"
    CANCELED = "CANCELED"
    REFUNDED = "REFUNDED"

    def __str__(self):
        return str(self.value)


class Invoice(Base):
    __tablename__ = "invoices"

    id: int = Column(Integer(), primary_key=True)  # type: ignore
    user_id: int = Column(Integer(), ForeignKey("users.id"), nullable=False)  # type: ignore
    reservation_id: int = Column(Integer(), ForeignKey("reservations.id"), nullable=False)  # type: ignore

    invoice_uuid: str = Column(String(100), unique=True, nullable=False)  # type: ignore

    create_date: datetime = Column(DateTime(), nullable=False)  # type: ignore
    stripe_payment_intent_id: str = Column(String(100))  # type: ignore

    charge_amount: float = Column(Float(), nullable=False)  # type: ignore
    status: Any = Column(Enum(InvoiceStatus), nullable=False)  # type: ignore
    description: str = Column(String(255))  # type: ignore

    def __init__(
        self,
        user_id: int,
        reservation_id: int,
        charge_amount: float,
        create_date: datetime,
        status: InvoiceStatus,
        description: str,
    ):
        self.user_id = user_id
        self.reservation_id = reservation_id
        self.charge_amount = charge_amount
        self.create_date = create_date
        self.status = status
        self.description = description

    def __repr__(self):
        return (
            f"<Invoice id={self.id}, user_id={self.user_id}, reservation_id={self.reservation_id}, "
            f"charge_amount={self.charge_amount}, create_date={self.create_date}, "
            f"status={self.status}, description={self.description}, "
            f"stripe_payment_intent_id={self.stripe_payment_intent_id},"
            f"invoice_uuid={self.invoice_uuid}>"
        )

    def json(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "reservation_id": self.reservation_id,
            "create_date": self.create_date,
            "charge_amount": self.charge_amount,
            "status": str(self.status),
            "description": self.description,
        }

    @staticmethod
    def from_row(row) -> "Invoice":
        out = Invoice(
            user_id=row["user_id"],
            reservation_id=row["reservation_id"],
            charge_amount=row["charge_amount"],
            create_date=row["create_date"],
            status=(
                row["status"]
                if isinstance(row["status"], InvoiceStatus)
                else InvoiceStatus(row["status"])
            ),
            description=row.get("description", ""),
        )

        out.id = row["id"]
        out.stripe_payment_intent_id = row.get("stripe_payment_intent_id", None)
        out.invoice_uuid = row.get("invoice_uuid", "")

        return out  # type:ignore


class InvoiceWithUserModel:
    invoice: Invoice
    user: User

    def __init__(self, invoice: Invoice, user: User):
        self.invoice = invoice
        self.user = user

    def json(self):
        return {"invoice": self.invoice.json(), "user": self.user.json_shareable()}


class InvoicePaginationOptions(PaginationOptions):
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
