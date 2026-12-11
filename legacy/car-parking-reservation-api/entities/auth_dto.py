from marshmallow import Schema, fields, validate


class LoginDto(Schema):
    email: str = fields.Email(required=True, validate=validate.Length(min=5, max=50))  # type: ignore
    password: str = fields.Str(required=True, validate=validate.Length(min=8, max=50))  # type: ignore


class RegisterDto(LoginDto):
    username: str = fields.Str(required=True, validate=validate.Length(min=3, max=30))  # type: ignore
    firstname: str = fields.Str(required=True, validate=validate.Length(min=1, max=50))  # type: ignore
    lastname: str = fields.Str(required=True, validate=validate.Length(min=1, max=50))  # type: ignore
    phone_number: str = fields.Str(required=True, validate=validate.Length(min=10, max=10))  # type: ignore
    citizen_id: str = fields.Str(required=True, validate=validate.Length(min=13, max=13))  # type: ignore


class ChangePasswordDto(Schema):
    password: str = fields.Str(required=True, validate=validate.Length(min=8, max=50))  # type: ignore
    new_password: str = fields.Str(required=True, validate=validate.Length(min=8, max=50))  # type: ignore


class AdminChangePasswordDto(ChangePasswordDto):
    user_id: int = fields.Int(required=True)  # type: ignore
