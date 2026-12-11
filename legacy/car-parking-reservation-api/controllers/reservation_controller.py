"""
auth blueprint
"""

from datetime import datetime
from http.client import CONFLICT, CREATED, FORBIDDEN, NOT_FOUND, OK

from flask import Blueprint, request

from controllers.functions import request_get_user
from decorators.auth import admin_only, login_required
from entities.reservation_dto import (
    ReservationAdminEndDto,
    ReservationCreateDto,
    ReservationEndDto,
    ReservationPaginationOptions,
)
from pagination.pagination import get_pagination_from_request
from services.car_service import CarService
from services.payment_service import PaymentService
from services.reservation_service import ParkingLotService, ReservationService
from util.validate_request import validate_request

blueprint = Blueprint("reservation", __name__, url_prefix="/reservation")


@blueprint.route("/create", methods=["POST"])
@login_required
def create_reservation():
    user = request_get_user()
    dto = validate_request(ReservationCreateDto, request)
    car = CarService.find_by_id(dto.car_id)
    parking_lot = ParkingLotService.find_by_id(dto.parking_lot_id)

    if parking_lot is None:
        return {"error": "Parking lot not found!"}, NOT_FOUND

    if car is None:
        return {"error": "Car not found!"}, NOT_FOUND

    reservation = ReservationService.create_reservation_wrapper(
        user, car, parking_lot, datetime.now()
    )

    return {
        "message": "Reservation created.",
        "reservation": reservation.json(),
    }, CREATED


@blueprint.route("/end", methods=["DELETE"])
@login_required
def end_reservation():
    # get user
    user = request_get_user()
    # validate request
    dto = validate_request(ReservationEndDto, request)
    # get reservation
    reservation = ReservationService.find_by_id(dto.id)

    # check is reservation exists
    if reservation:
        # check is user own reservation
        if reservation.user_id != user.id:
            return {"error": "User not own reservation"}, FORBIDDEN

        # check is reservation already end
        if reservation.end_time:
            return {"error": "Reservation already end!"}, CONFLICT

        # end reservation
        ReservationService.end_reservation(reservation, datetime.now())

        # create invoice
        created_invoice = PaymentService.create_invoice_wrapper(reservation)

        # return success response
        return {"message": "Reservation ended.", "invoice": created_invoice.json()}, OK

    # reservation not found
    return {"error": "Reservation not found!"}, NOT_FOUND


@blueprint.route("/list", methods=["GET"])
@login_required
def user_reservation():
    user = request_get_user()
    pagination_options = get_pagination_from_request(request)
    reservation_pagination_options = ReservationPaginationOptions.from_options(
        pagination_options, user
    )

    try:
        result = ReservationService.pagination_reservation(
            reservation_pagination_options
        )
    except Exception as e:
        print("user_reservation->pagination_reservation error", e)

    return result.json()


@blueprint.route("/admin/end", methods=["DELETE"])
@admin_only
def admin_end_reservation():
    # validate request
    dto = validate_request(ReservationAdminEndDto, request)
    # get reservation
    reservation = ReservationService.find_by_id(dto.id)

    # check is reservation exists
    if reservation is None:
        # reservation not found
        return {"error": "Reservation not found!"}, NOT_FOUND

    # check is reservation already end
    if reservation.end_time:
        return {"error": "Reservation already end!"}, CONFLICT

    # end reservation
    ReservationService.end_reservation(reservation, datetime.now())

    # create invoice
    invoice = None
    if dto.create_invoice:
        invoice = PaymentService.create_invoice_wrapper(reservation)

    # return success response
    return {
        "message": "Reservation ended.",
        "invoice": invoice.json() if invoice is not None else None,
    }, OK


@blueprint.route("/admin/list", methods=["GET"])
@admin_only
def admin_pagination_reservation():
    pagination_options = get_pagination_from_request(request)
    reservation_pagination_options = ReservationPaginationOptions.from_options(
        pagination_options, None
    )

    try:
        result = ReservationService.pagination_reservation(
            reservation_pagination_options
        )
    except Exception as e:
        print("user_reservation->pagination_reservation error", e)

    return result.json()
