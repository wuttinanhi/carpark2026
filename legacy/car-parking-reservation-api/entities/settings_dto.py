from marshmallow import Schema, fields, validate


class SettingDto(Schema):
    charge_within_hour = fields.Float(required=True, validate=validate.Range(min=0))
    charge_more_than_a_hour = fields.Float(required=True, validate=validate.Range(min=0))
    charge_more_than_a_day = fields.Float(required=True, validate=validate.Range(min=0))
