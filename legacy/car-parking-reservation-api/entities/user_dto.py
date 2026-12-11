from marshmallow import Schema, fields, validate


class UserUpdateDTO(Schema):
    firstname = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    lastname = fields.Str(required=True, validate=validate.Length(min=1, max=50))
    phone_number = fields.Str(required=True, validate=validate.Length(min=10, max=10))
    citizen_id = fields.Str(required=True, validate=validate.Length(min=13, max=13))


# class AdminUpdateUserDto(UpdateUserDto):
#     id = fields.Int(required=True)


class GetUserDto(Schema):
    id = fields.Int(required=True)
