"""
user model
"""

import enum

from sqlalchemy import Column, Integer, String

from database.database import Base


class UserRole(enum.Enum):
    USER = "USER"
    ADMIN = "ADMIN"

    def __str__(self):
        return str(self.value)

    def __eq__(self, other):
        if isinstance(other, str):
            return self.value == other
        return super().__eq__(other)

    @staticmethod
    def from_str(label: str) -> "UserRole":
        if label.upper() == "ADMIN":
            return UserRole.ADMIN
        return UserRole.USER


class User(Base):
    __tablename__ = "users"

    id: int = Column(Integer, primary_key=True)  # type: ignore
    email: str = Column(String(50), unique=True)  # type: ignore
    password: str = Column(String(100))  # type: ignore
    username: str = Column(String(30), unique=True)  # type: ignore
    firstname: str = Column(String(50))  # type: ignore
    lastname: str = Column(String(50))  # type: ignore
    phone_number: str = Column(String(10))  # type: ignore
    citizen_id: str = Column(String(13))  # type: ignore
    role: UserRole = Column(String(20), default=str(UserRole.USER))  # type: ignore

    def __init__(
        self,
        email: str,
        password: str,
        username: str,
        firstname: str,
        lastname: str,
        phone_number: str,
        citizen_id: str,
    ):
        self.email = email
        self.password = password
        self.username = username
        self.firstname = firstname
        self.lastname = lastname
        self.phone_number = phone_number
        self.citizen_id = citizen_id
        self.role = UserRole.USER

    def __repr__(self):
        return f"<User id={self.id} email={self.email} username={self.username}>"

    def json(self):
        return {
            "id": self.id,
            "username": self.username,
            "role": str(self.role),
        }

    def json_shareable(self):
        return {
            "id": self.id,
            "email": self.email,
            "username": self.username,
            "firstname": self.firstname,
            "lastname": self.lastname,
            "phone_number": self.phone_number,
            "role": str(self.role),
        }

    def json_full(self):
        return {
            "id": self.id,
            "email": self.email,
            "username": self.username,
            "firstname": self.firstname,
            "lastname": self.lastname,
            "phone_number": self.phone_number,
            "citizen_id": self.citizen_id,
            "role": str(self.role),
        }

    @staticmethod
    def from_row(row) -> "User":
        # print("from_row input:", row)  # Debugging line

        out = User(
            email=row["email"],
            password=row["password"],
            username=row["username"],
            firstname=row["firstname"],
            lastname=row["lastname"],
            phone_number=row["phone_number"],
            citizen_id=row["citizen_id"],
        )

        out.id = row["id"]
        out.role = UserRole.from_str(row["role"])

        return out
