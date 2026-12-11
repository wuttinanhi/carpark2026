"""
auth blueprint
"""

import os

from flask import Blueprint, request
from werkzeug.exceptions import Unauthorized

from controllers.functions import request_get_user
from decorators.auth import admin_only, login_required
from entities.auth_dto import (
    AdminChangePasswordDto,
    ChangePasswordDto,
    LoginDto,
    RegisterDto,
)
from entities.user import User
from services.jwt_service import JwtService
from services.user_service import UserService
from util.validate_request import validate_request

blueprint = Blueprint("auth", __name__, url_prefix="/auth")


@blueprint.route("/login", methods=["POST"])
def login():
    dto = validate_request(LoginDto, request)
    check = UserService.login(dto.email, dto.password)

    if check:
        user = UserService.find_by_email(dto.email)

        if user is None:
            return {"error": "Invalid login!"}, 401

        token = JwtService.create_user_jwt_wrapper(user)

        return {"token": token}, 200

    return {"error": "Invalid login!"}, 401


@blueprint.route("/register", methods=["POST"])
def register():
    data = validate_request(RegisterDto, request)
    UserService.register(
        User(
            email=data.email,
            password=data.password,
            username=data.username,
            firstname=data.firstname,
            lastname=data.lastname,
            phone_number=data.phone_number,
            citizen_id=data.citizen_id,
        )
    )
    return {"message": "Successfully registered"}, 201


@blueprint.route("/changepassword", methods=["PATCH"])
@login_required
def change_password():
    user = request_get_user()
    data = validate_request(ChangePasswordDto, request)

    check_password = UserService.compare_password(user, data.password)
    if check_password is False:
        raise Unauthorized("Invalid password!")

    UserService.change_password(user, data.new_password)

    return {"message": "Successfully change password."}, 200


@blueprint.route("/admin/changepassword", methods=["PATCH"])
@admin_only
def admin_change_password():
    data = validate_request(AdminChangePasswordDto, request)
    user = UserService.find_by_id(data.user_id)
    if user is None:
        return {"error": "User not found."}, 404
    UserService.change_password(user, data.new_password)
    return {"message": "Successfully change user password."}, 200
