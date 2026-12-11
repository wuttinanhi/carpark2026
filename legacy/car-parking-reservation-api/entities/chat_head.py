from datetime import datetime
from typing import Any

from sqlalchemy import Column, DateTime, ForeignKey, Integer

from database import Base


class ChatHead(Base):
    __tablename__ = "chat_heads"

    id: int = Column(Integer(), primary_key=True)  # type: ignore
    user_id: int = Column(Integer(), ForeignKey("users.id"), nullable=False)  # type: ignore
    target_user_id: int = Column(Integer(), ForeignKey("users.id"), nullable=False)  # type: ignore
    last_update_date: datetime = Column(DateTime(), nullable=False)  # type: ignore

    def __init__(self, user_id: int, target_user_id: int, last_update_date=datetime.now()):
        self.user_id = user_id
        self.target_user_id = target_user_id
        self.last_update_date = last_update_date
        self.last_chat: Any = None
        self.target_user: Any = None

    def __repr__(self):
        return f"<ChatHead id={self.id} user_id={self.user_id} target_user_id={self.target_user_id} last_update_date={self.last_update_date}>"

    def json(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "target_user_id": self.target_user_id,
            "last_update_date": str(self.last_update_date),
            "last_chat": self.last_chat.json() if self.last_chat else None,
            "target_user": self.target_user.json_shareable()
            if self.target_user
            else None,
        }

    @staticmethod
    def from_row(row: Any):
        out = ChatHead(
            user_id=row["user_id"],
            target_user_id=row["target_user_id"],
            last_update_date=row["last_update_date"],
        )
        out.id = row["id"]  # type: ignore
        # print("chat head from_row last_update_date", out.last_update_date)
        return out
