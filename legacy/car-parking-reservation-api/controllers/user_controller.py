"""
user blueprint
"""
from http import HTTPStatus

from flask import Blueprint, request

from controllers.functions import request_get_user
from decorators.auth import admin_only, login_required
from entities.user_dto import GetUserDto, UserUpdateDTO
from pagination.pagination import get_pagination_from_request
from services.user_service import UserPaginationOptions, UserService
from util.validate_request import validate_request

blueprint = Blueprint("user", __name__, url_prefix="/user")


@blueprint.route("/me", methods=["GET"])
@login_required
def user_detail():
    user = request_get_user()
    return user.json_full()


@blueprint.route("/update", methods=["PATCH"])
@login_required
def update_user():
    user = request_get_user()
    data = validate_request(UserUpdateDTO, request)

    user.firstname = data.firstname
    user.lastname = data.lastname
    user.phone_number = data.phone_number
    user.citizen_id = data.citizen_id

    UserService.update(user)
    return {"message": "Successfully updated user."}, 200


@blueprint.route("/admin/search", methods=["GET"])
@admin_only
def admin_user_search():
    pagination_options = get_pagination_from_request(request)

    user_pagination_options = UserPaginationOptions.from_options(
        pagination_options, True
    )

    paginate_user_result = UserService.paginate_user(user_pagination_options)

    response = paginate_user_result.json()

    # print("paginate_user_result", paginate_user_result)

    if user_pagination_options.full_user:
        new_data = []
        for user in paginate_user_result.data:
            new_data.append(user.json_full())
        response["data"] = new_data

    return response


@blueprint.route("/admin/update", methods=["PATCH"])
@admin_only
def admin_update_user():
    try:
        target_user_id = int(request.args.get("id"))
    except (TypeError, ValueError):
        return {"message": "Expected int query id"}, HTTPStatus.BAD_REQUEST

    dto = validate_request(UserUpdateDTO, request)

    user = UserService.find_by_id(target_user_id)
    if not user:
        return {"message": "User not found."}, 404

    user.firstname = dto.firstname
    user.lastname = dto.lastname
    user.phone_number = dto.phone_number
    user.citizen_id = dto.citizen_id

    UserService.update(user)

    return {"message": "Successfully updated user."}, 200


@blueprint.route("/get", methods=["GET"])
@login_required
def get_user():
    # force only for logged-in user
    _user = request_get_user()

    dto = validate_request(GetUserDto, request, method="GET")

    user = UserService.find_by_id(dto.id)
    if not user:
        return {"message": "User not found."}, 404

    return user.json_shareable(), 200
