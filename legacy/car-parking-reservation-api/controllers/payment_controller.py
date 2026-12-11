"""
payment blueprint
"""

import json
from http.client import FORBIDDEN, NOT_FOUND, OK

import stripe
import stripe.error
from flask import Blueprint, current_app, jsonify, request
from marshmallow import Schema, fields, validate

from controllers.functions import request_get_user
from database.database import get_db_connector
from decorators.auth import admin_only, login_required
from entities.payment import InvoicePaginationOptions, InvoiceStatus
from entities.payment_dto import InvoiceUpdateDto, PayInvoiceDto
from pagination.pagination import get_pagination_from_request
from services.payment_service import PaymentService
from util.validate_request import validate_request

blueprint = Blueprint("payment", __name__, url_prefix="/payment")


@blueprint.route("/invoice/list", methods=["GET"])
@login_required
def paginate_invoice():
    user = request_get_user()
    pagination_options = get_pagination_from_request(request)
    invoice_pagination_options = InvoicePaginationOptions.from_options(
        pagination_options, user
    )

    # print("paginate_invoice invoice_pagination_options", invoice_pagination_options)

    invoice_pagination_result = PaymentService.pagination_invoice(
        invoice_pagination_options
    )

    return invoice_pagination_result.json()


@blueprint.route("/invoice/pay", methods=["POST"])
@login_required
def pay_invoice():
    user = request_get_user()
    data = validate_request(PayInvoiceDto, request)
    invoice = PaymentService.get_invoice_by_id(data.id)

    if invoice is None:
        return {"error": "Invoice not found!"}, NOT_FOUND

    if invoice.user_id != user.id:
        return {"error": "Invoice not own by user!"}, FORBIDDEN

    intent = PaymentService.create_stripe_pay_intent(invoice)
    return {"stripe_client_secret": intent.client_secret}


@blueprint.route("/stripe/webhook", methods=["POST"])
def stripe_webhook():
    event = None
    payload = request.data

    # try load json payload
    try:
        event = json.loads(payload)
    except Exception as e:
        print("⚠️  Webhook error while parsing basic request." + str(e))
        return jsonify(success=False)

    # get signature header
    sig_header = request.headers.get("stripe-signature")
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, PaymentService.STRIPE_WEBHOOK_SECRET
        )
    except stripe.error.SignatureVerificationError as e:
        print("⚠️  Webhook signature verification failed." + str(e))
        return jsonify(success=False)

    # check event is none
    if event is None:
        return jsonify(success=False)

    # handle event
    if event and event["type"] == "payment_intent.succeeded":
        payment_intent: stripe.PaymentIntent = event["data"]["object"]
        invoice = PaymentService.get_invoice_by_stripe_payment_intent_id(
            payment_intent["id"]
        )
        if invoice is None:
            print(
                "Invoice for payment intent id {} not found.".format(
                    payment_intent["id"]
                )
            )
            return jsonify(success=False)

        PaymentService.handle_stripe_payment_intent(invoice, payment_intent)

        print("Payment for {} succeeded".format(payment_intent["amount"]))
    else:
        # Unexpected event type
        print("Unhandled event type {}".format(event["type"]))

    # return success
    return jsonify(success=True)


@blueprint.route("/stripe/public_key", methods=["GET"])
def stripe_public_key():
    return {"key": PaymentService.STRIPE_PUBLIC_KEY}


@blueprint.route("/admin/list", methods=["GET"])
@admin_only
def admin_invoice_list():
    pagination_options = get_pagination_from_request(request)
    invoice_pagination_options = InvoicePaginationOptions.from_options(
        pagination_options, None
    )

    invoice_pagination_result = PaymentService.pagination_invoice(
        invoice_pagination_options
    )
    return invoice_pagination_result.json()


@blueprint.route("/admin/update", methods=["PATCH"])
@admin_only
def admin_invoice_update():
    req = validate_request(InvoiceUpdateDto, request)

    invoice = PaymentService.get_invoice_by_id(req.id)  # type: ignore
    if invoice is None:
        return {"error": "Invoice not found!"}, NOT_FOUND

    invoice.charge_amount = req.charge_amount
    invoice.status = req.status
    invoice.description = req.description

    PaymentService.update_invoice(invoice)
    return {"message": "Successfully updated invoice."}, OK
