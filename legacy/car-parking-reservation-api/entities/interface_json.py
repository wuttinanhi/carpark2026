from typing import Protocol


class Jsonable(Protocol):
    def json(self) -> str:
        return ""
