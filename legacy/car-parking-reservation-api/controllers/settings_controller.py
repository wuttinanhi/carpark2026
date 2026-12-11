"""
auth blueprint
"""

from http.client import OK

from flask import Blueprint, request

from decorators.auth import admin_only
from entities.settings import Setting
from entities.settings_dto import SettingDto
from services.settings_service import SettingService
from util.validate_request import validate_request

blueprint = Blueprint("settings", __name__, url_prefix="/settings")


@blueprint.route("/admin/set", methods=["POST"])
@admin_only
def set_settings():
    dto = validate_request(SettingDto, request)
    settings = Setting(
        dto.charge_within_hour,       # type: ignore
        dto.charge_more_than_a_hour,  # type: ignore
        dto.charge_more_than_a_day,   # type: ignore
    )
    SettingService.set_settings(settings)
    return {"message": "Setting complete."}, OK


@blueprint.route("/get", methods=["GET"])
def get_settings():
    setting = SettingService.get_settings()
    return setting.json()
