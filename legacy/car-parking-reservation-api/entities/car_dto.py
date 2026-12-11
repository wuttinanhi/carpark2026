from marshmallow import Schema, fields, validate

from entities.car import Car
from entities.user import User


class CarAddDto(Schema):
    license_plate = fields.Str(required=True, validate=validate.Length(min=2, max=10))
    type = fields.Str(required=True, validate=validate.Length(min=3, max=10))


class AdminCarAddDTO(CarAddDto):
    owner_id = fields.Int(required=True)


class CarUpdateDto(CarAddDto):
    id = fields.Int(required=True)


class AdminCarUpdateDTO(CarUpdateDto):
    owner_id = fields.Int(required=True)


class CarDeleteDto(Schema):
    id = fields.Int(required=True)


class CarSearchDto(Schema):
    license_plate = fields.Str(required=True, validate=validate.Length(min=2, max=10))


class CarPaginationResult:
    def __init__(self, raw):
        self.car: Car = raw[0]
        self.user: User = raw[1]

    def json(self):
        return {"car": self.car.json(), "user": self.user.json_shareable()}
