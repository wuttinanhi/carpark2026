"""
chat model
"""

from datetime import datetime
from typing import Any

from marshmallow import fields, validate
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String

from database import Base
from pagination.pagination import PaginationOptions


class Chat(Base):
    __tablename__ = "chats"

    id: int = Column(Integer(), primary_key=True)  # type: ignore
    from_user_id: int = Column(Integer(), ForeignKey("users.id"), nullable=False)  # type: ignore
    to_user_id: int = Column(Integer(), ForeignKey("users.id"), nullable=False)  # type: ignore
    message: str = Column(String(255), nullable=False)  # type: ignore
    send_date: datetime = Column(DateTime(), nullable=False)  # type: ignore

    def __init__(
        self,
        from_user_id: int,
        to_user_id: int,
        message: str,
        send_date=datetime.now(),
    ):
        self.from_user_id = from_user_id
        self.to_user_id = to_user_id
        self.message = message
        self.send_date = send_date

    def __repr__(self):
        return f"<Chat id={self.id} from_user_id={self.from_user_id} to_user_id={self.to_user_id} send_date={self.send_date} message={self.message!r}>"

    def json(self):
        return {
            "id": self.id,
            "from_user_id": self.from_user_id,
            "to_user_id": self.to_user_id,
            "send_date": str(self.send_date),
            "message": self.message,
        }

    @staticmethod
    def from_row(row: Any) -> "Chat":
        out = Chat(
            from_user_id=row["from_user_id"],
            to_user_id=row["to_user_id"],
            message=row["message"],
            send_date=row["send_date"],
        )
        out.id = row["id"]
        return out


class ChatHistoryPaginationOptions(PaginationOptions):
    @classmethod
    def from_options(
        cls, pagination_options: PaginationOptions, from_user_id: int, to_user_id: int
    ) -> "ChatHistoryPaginationOptions":
        out = cls(
            page=pagination_options.page,
            limit=pagination_options.limit,
            sort_by=pagination_options.sort_by,
            order_by=pagination_options.order_by,
            search=pagination_options.search,
        )

        out.from_user_id = from_user_id
        out.to_user_id = to_user_id

        return out

    from_user_id: int = fields.Integer(required=True, validate=validate.Range(min=1))  # type: ignore
    to_user_id: int = fields.Integer(required=True, validate=validate.Range(min=1))  # type: ignore
