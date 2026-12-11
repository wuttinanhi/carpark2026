from marshmallow import Schema, fields, validate

from entities.payment import InvoiceStatus


class PayInvoiceDto(Schema):
    id: int = fields.Int(required=True)  # type: ignore


class InvoiceUpdateDto(Schema):
    id: int = fields.Int(required=True)  # type: ignore
    charge_amount: float = fields.Float(required=True, validate=validate.Range(min=0))  # type: ignore
    status = fields.String(
        required=True, validate=validate.OneOf([e.value for e in InvoiceStatus])
    )
    description: str = fields.String(required=True, validate=validate.Length(max=255))  # type: ignore
