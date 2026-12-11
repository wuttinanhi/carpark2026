"""
auth blueprint
"""

from http import HTTPStatus

from flask import Blueprint, request
from werkzeug.exceptions import Forbidden

from controllers.functions import request_get_user
from decorators.auth import admin_only, login_required
from entities.car_dto import (
    AdminCarAddDTO,
    CarAddDto,
    CarDeleteDto,
    CarSearchDto,
    CarUpdateDto,
    AdminCarUpdateDTO,
)
from pagination.pagination import get_pagination_from_request
from services.car_service import CarService
from services.user_service import UserService
from util.validate_request import validate_request

blueprint = Blueprint("car", __name__, url_prefix="/car")


@blueprint.route("/add", methods=["POST"])
@login_required
def add_car():
    user = request_get_user()
    dto = validate_request(CarAddDto, request)
    CarService.create(user, dto.license_plate, dto.type)
    return {"message": "Car created."}, HTTPStatus.CREATED


@blueprint.route("/remove", methods=["DELETE"])
@login_required
def remove_car():
    user = request_get_user()
    data = validate_request(CarDeleteDto, request)
    car = CarService.find_by_id(data.id)

    if car is None:
        return {"error": "Car not found!"}, HTTPStatus.NOT_FOUND

    # check if user own the car
    is_user_own_car = CarService.is_user_own_car(user, car)
    if is_user_own_car is False:
        return {"error": "Forbidden"}, HTTPStatus.FORBIDDEN

    CarService.delete(car)
    return {"message": "Car deleted."}, HTTPStatus.OK


@blueprint.route("/list", methods=["GET"])
@login_required
def list_car_by_user():
    response = []
    user = request_get_user()
    all_user_cars = []

    try:
        all_user_cars = CarService.get_all_car_by_user(user)
    except Exception as e:
        print("ERROR find_all_car_by_user->CarService.find_all_car_by_user", e)

    for car in all_user_cars:
        response.append(car.json())

    return response


@blueprint.route("/update", methods=["PATCH"])
@login_required
def update_car():
    user = request_get_user()
    dto = validate_request(CarUpdateDto, request)
    car = CarService.find_by_id(dto.id)

    if car is None:
        return {"error": "Car not found!"}, HTTPStatus.NOT_FOUND

    if car.owner_id != user.id:
        raise Forbidden("Car not owned by user!")

    # update car data
    car.license_plate = dto.license_plate
    car.type = dto.type

    CarService.update(car)
    return {"message": "Successfully updated car."}, 200


@blueprint.route("/search", methods=["POST"])
@login_required
def search_car_by_license_plate():
    dto = validate_request(CarSearchDto, request)

    car = CarService.find_by_license_plate(dto.license_plate)
    if car is None:
        return {"error": "Car not found!"}, HTTPStatus.NOT_FOUND

    response = car.json()

    # populate user
    pop_car_owner = UserService.find_by_id(car.owner_id)
    if pop_car_owner:
        response["owner"] = pop_car_owner.json_shareable()
        # return {"error": "Car owner not found!"}, HTTPStatus.NOT_FOUND

    return response


@blueprint.route("/admin/list", methods=["GET"])
@admin_only
def admin_pagination_car():
    pagination_options = get_pagination_from_request(request)
    result = CarService.paginate_car(pagination_options)

    # populate user
    new_data = []
    for car in result.data:
        car_user = UserService.find_by_id(car.owner_id)
        if car_user:
            # print("car_user", car_user)
            car.user = car_user
        new_data.append(car)

    result.data = new_data

    return result.json()


@blueprint.route("/admin/add", methods=["POST"])
@admin_only
def admin_add_car():
    dto = validate_request(AdminCarAddDTO, request)

    target_user = UserService.find_by_id(dto.owner_id)
    if target_user is None:
        return {"error": "user not found!"}, HTTPStatus.NOT_FOUND

    new_car = CarService.create(target_user, dto.license_plate, dto.type)

    # populate user
    pop_user = UserService.find_by_id(new_car.owner_id)
    if pop_user is not None:
        new_car.user = pop_user

    return new_car.json(), HTTPStatus.CREATED


@blueprint.route("/admin/update", methods=["PATCH"])
@admin_only
def admin_update_car():
    dto = validate_request(AdminCarUpdateDTO, request)
    car = CarService.find_by_id(dto.id)

    if car is None:
        return {"error": "Car not found!"}, HTTPStatus.NOT_FOUND

    car.owner_id = dto.owner_id
    car.license_plate = dto.license_plate
    car.type = dto.type

    updated_car = CarService.update(car)

    # populate user
    pop_user = UserService.find_by_id(car.owner_id)
    if pop_user is not None:
        updated_car.user = pop_user

    return updated_car.json(), 200


@blueprint.route("/admin/remove", methods=["DELETE"])
@admin_only
def admin_remove_car():
    data = validate_request(CarDeleteDto, request)
    car = CarService.find_by_id(data.id)

    if car is None:
        return {"error": "Car not found!"}, HTTPStatus.NOT_FOUND

    CarService.delete(car)

    return {"message": "Car deleted."}, HTTPStatus.OK
