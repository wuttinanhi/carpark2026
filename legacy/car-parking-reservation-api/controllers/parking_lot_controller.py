"""
auth blueprint
"""
from http import HTTPStatus

from flask import Blueprint, request

from decorators.auth import admin_only, login_required
from entities.parking_lot_dto import (
    ParkingLotAddDto,
    ParkingLotDeleteDto,
    ParkingLotUpdateDto,
)
from services.parking_lot_service import ParkingLotService
from util.validate_request import validate_request

blueprint = Blueprint("parking_lot", __name__, url_prefix="/parking_lot")


@blueprint.route("/admin/add", methods=["POST"])
@admin_only
def add_parking_lot():
    dto = validate_request(ParkingLotAddDto, request)
    new_parking_lot = ParkingLotService.create_wrapper(dto.location, dto.open_status)  # type: ignore
    return new_parking_lot.json(), HTTPStatus.CREATED


@blueprint.route("/admin/remove", methods=["DELETE"])
@admin_only
def remove_parking_lot():
    dto = validate_request(ParkingLotDeleteDto, request)
    parking_lot = ParkingLotService.find_by_id(dto.id)  # type: ignore

    # check is parking lot none
    if parking_lot is None:
        return {"error": "Parking lot not found!"}, HTTPStatus.NOT_FOUND

    # check parking lot valid for delete
    is_available = ParkingLotService.is_parking_lot_available(parking_lot)
    if not is_available:
        return {"error": "Parking lot busy!"}, HTTPStatus.FORBIDDEN

    ParkingLotService.delete(parking_lot)

    return {"message": "Parking lot deleted."}, HTTPStatus.OK


@blueprint.route("/admin/update", methods=["PATCH"])
@admin_only
def update_parking_lot():
    dto = validate_request(ParkingLotUpdateDto, request)
    parking_lot = ParkingLotService.find_by_id(dto.id)  # type: ignore

    if parking_lot is None:
        return {"error": "Parking lot not found!"}, HTTPStatus.NOT_FOUND

    parking_lot.location = dto.location
    parking_lot.open_status = dto.open_status

    updated_parking_lot = ParkingLotService.update(parking_lot)

    return updated_parking_lot.json(), HTTPStatus.OK


@blueprint.route("/admin/available", methods=["GET"])
@admin_only
def admin_available_parking_lot():
    parking_lots = ParkingLotService.get_all_parking_lot_with_available_status()

    response = []
    for obj in parking_lots:
        response.append(obj.json_full())

    return response, HTTPStatus.OK


@blueprint.route("/available", methods=["GET"])
@login_required
def available_parking_lot():
    parking_lots = ParkingLotService.get_all_parking_lot_with_available_status()

    response = []
    for obj in parking_lots:
        response.append(obj.json())

    return response, HTTPStatus.OK
