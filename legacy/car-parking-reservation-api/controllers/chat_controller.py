"""
auth blueprint
"""

import pprint

from flask import Blueprint, request

from controllers.functions import request_get_user
from decorators.auth import login_required
from entities.chat import ChatHistoryPaginationOptions
from pagination.pagination import PaginationOptions, get_pagination_from_request
from services.chat_service import ChatService
from services.user_service import UserService

blueprint = Blueprint("chat", __name__, url_prefix="/chat")


@blueprint.route("/chat_head/list", methods=["GET"])
@login_required
def list_chat_head():
    user = request_get_user()
    pagination_options = get_pagination_from_request(request)
    chat_head_result = ChatService.paginate_chat_head(user, pagination_options)
    return chat_head_result.json()


@blueprint.route("/chat/list", methods=["GET"])
@login_required
def list_chat():
    user = request_get_user()

    pagination_options = get_pagination_from_request(request)

    query = request.args.to_dict()

    # print("list_chat->request_query", pprint.pformat(query))

    opts = ChatHistoryPaginationOptions.from_options(
        pagination_options,
        user.id,
        query["to_user_id"],  # type: ignore
    )

    # print("list_chat->opts", opts)

    chat_history_result = ChatService.paginate_chat_history(opts)  # type: ignore

    return chat_history_result.json()
