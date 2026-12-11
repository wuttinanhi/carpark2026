"""
pagination class wrapper
"""

from enum import Enum
from typing import Any, Callable, Dict, Generic, List, Optional, TypeVar

from flask import Request
from marshmallow import fields, validate

from database.database import get_db_connector
from util.validate_request import validate_object


class PaginationSortOptions(Enum):
    ASC = "ASC"
    DESC = "DESC"

    def __str__(self):
        return str(self.value)


T = TypeVar("T")


class PaginationResult(Generic[T]):
    def __init__(
        self,
        data: List[T],
        current_page: int,
        per_page: int,
        total_page: int,
        total_items: int,
    ):
        self.data = data
        self.current_page = current_page
        self.per_page = per_page
        self.total_page = total_page
        self.total_items = total_items

    def json(self) -> dict:
        """Convert to dictionary for JSON serialization"""
        return {
            "data": [item.json() for item in self.data],  # type: ignore
            "current_page": self.current_page,
            "per_page": self.per_page,
            "total_page": self.total_page,
            "total_items": self.total_items,
        }

    def __repr__(self):
        return f"<PaginationResult current_page={self.current_page} per_page={self.per_page} total_page={self.total_page} total_items={self.total_items} data_len={len(self.data)}>"


class PaginationOptions:  # Schema
    page: int = fields.Integer(required=True, validate=validate.Range(min=1))  # type: ignore
    limit: int = fields.Integer(required=True, validate=validate.Range(min=1, max=100))  # type: ignore
    sort_by: str = fields.String(required=True, validate=validate.Length(min=1, max=4))  # type: ignore
    order_by: str = fields.String(required=True, validate=validate.Length(min=1, max=50))  # type: ignore
    search: str = fields.String(
        required=False, validate=validate.Length(min=0, max=50), dump_default=""
    )  # type: ignore

    def __init__(
        self,
        page: int = 1,
        limit: int = 10,
        sort_by: str = "ASC",
        order_by: str = "id",
        search: str = "",
        # *args,
        # **kwargs
    ):
        # super().__init__(*args, **kwargs)
        self.page = page
        self.limit = limit
        self.sort_by = sort_by
        self.order_by = order_by
        self.search = search

    @classmethod
    def from_dict(cls, d: dict, schem: T) -> T:
        template = cls if cls is None else schem
        vobj = validate_object(template, d)
        return vobj

    def get_limit(self):
        # Ensure limit is within allowed bounds (1-100)
        if self.limit < 1:
            return 1
        if self.limit > 100:
            return 100
        return self.limit

    def get_order_by(self):
        # Return the order_by field, defaulting to 'id' if empty
        return self.order_by if self.order_by else "id"

    def get_offset(self):
        # Calculate offset based on page and limit
        limit = self.get_limit()
        page = self.page if self.page > 0 else 1
        return (page - 1) * limit

    def get_sort_by(self):
        self.sort_by = "ASC" if (self.sort_by or "").upper() == "ASC" else "DESC"
        return self.sort_by

    def get_page(self):
        if self.page < 1:
            return 1
        if self.page > 1000000:
            return 1000000
        return self.page


def get_pagination_from_request(request: Request) -> PaginationOptions:
    # Get pagination parameters from request query parameters, with defaults
    try:
        page = int(request.args.get("page", 1))
    except (TypeError, ValueError):
        page = 1

    try:
        limit = int(request.args.get("limit", 10))
    except (TypeError, ValueError):
        limit = 10

    order_by = request.args.get("order_by", "id")
    sort_by = request.args.get("sort_by", "ASC")
    search = request.args.get("search", "")

    out = PaginationOptions(page, limit, sort_by, order_by, search)

    return out


TT = TypeVar("TT")


class PaginationWrapper(Generic[TT]):
    def __init__(
        self,
        base_sql: str,
        row_mapper: Callable[[dict], Any],
        allowed_fields: Dict[str, str],
        default_field: str,
    ):
        self.base_sql: str = base_sql

        self.where_clauses: List[str] = []
        self.params: Dict[str, Any] = {}

        self.current_page = 1
        self.limit = 100
        self.offset = 0

        self.row_mapper = row_mapper
        self.allowed_fields = allowed_fields
        self.default_field = default_field

    def add_where(self, clause: str, params: Optional[Dict[str, Any]] = None) -> None:
        if clause and clause.strip() != "":
            self.where_clauses.append(clause)
        if params:
            self.params.update(params)

    def __get_where_sql(self) -> str:
        sql = ""
        if self.where_clauses:
            sql += " WHERE " + (" AND ".join(self.where_clauses))
        return sql

    def __get_order_by(self, order_by_field: str, direction: str) -> str:
        order_by_field = self.allowed_fields.get(order_by_field, self.default_field)
        direction = "ASC" if (direction or "").upper() == "ASC" else "DESC"
        return f" ORDER BY {order_by_field} {direction}"

    # FIX: page 2 = total items 0 and total pages 0
    def execute(self, pagination_options: PaginationOptions) -> PaginationResult[T]:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                # Build data SQL (with limit & offset)
                sql = self.base_sql
                sql = str.replace(sql, " FROM ", " , COUNT(*) OVER() as total FROM ")

                # cap limit to 1 to 100
                limit = pagination_options.get_limit()
                current_page = pagination_options.get_page()
                offset = pagination_options.get_offset()

                # store as named params
                self.params["limit"] = limit
                self.params["offset"] = offset

                # store in variable
                self.current_page = current_page
                self.limit = limit
                self.offset = offset

                # add where
                sql += self.__get_where_sql()

                # add order by
                sql += self.__get_order_by(
                    pagination_options.get_order_by(), pagination_options.get_sort_by()
                )

                # add limit to query
                sql += " LIMIT %(limit)s "

                # add offset to query
                sql += " OFFSET %(offset)s "

                # execute query
                cursor.execute(sql, self.params)
                rows: List[Any] = cursor.fetchall()

                # map rows to object using mapper fn
                data: List[T] = [self.row_mapper(row) for row in rows]

                # get total items count from first row
                total_items = 0
                if len(rows) > 0:
                    total_items = rows[0].get("total", 0)

                # print("EXECUTED QUERY\n", cursor._executed, "\n\n")

                # Calculate total page
                total_page = (
                    (total_items + self.limit - 1) // self.limit
                    if self.limit > 0
                    else 0
                )

                result = PaginationResult(
                    data=data,
                    current_page=self.current_page,
                    per_page=self.limit,
                    total_page=total_page,
                    total_items=total_items,
                )

                # print("PaginationResult", result)

                return result
