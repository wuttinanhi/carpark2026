"""
chat socket handler
"""

import datetime

from flask import request
from flask_socketio import Namespace, emit
from werkzeug.exceptions import BadRequest, NotFound, Unauthorized

from entities.chat import ChatHistoryPaginationOptions
from entities.user import User
from pagination.pagination import PaginationOptions
from services.auth_service import AuthService
from services.chat_service import ChatService
from services.user_service import UserService


# map socketio sid to user
class ChatUserAndSIDMapper:
    user_sid_map = {}
    sid_user_map = {}

    @staticmethod
    def add(user: User, sid: str):
        is_exists = ChatUserAndSIDMapper.user_sid_map.get(user.id, None)
        if is_exists:
            ChatUserAndSIDMapper.remove(user)
        ChatUserAndSIDMapper.user_sid_map[user.id] = sid
        ChatUserAndSIDMapper.sid_user_map[sid] = user

    @staticmethod
    def remove(user: User):
        sid = ChatUserAndSIDMapper.user_sid_map.get(user.id, None)
        if sid:
            del ChatUserAndSIDMapper.user_sid_map[user.id]
            del ChatUserAndSIDMapper.sid_user_map[sid]

    @staticmethod
    def from_user_to_sid(user: User) -> str:
        sid = ChatUserAndSIDMapper.user_sid_map.get(user.id, None)
        if sid is None:
            raise NotFound(f"user_to_sid: {user.id}")
        return sid

    @staticmethod
    def from_sid_to_user(sid: str) -> User:
        user = ChatUserAndSIDMapper.sid_user_map.get(sid, None)
        if user is None:
            raise NotFound(f"sid_to_user: {sid}")
        return user


class ChatHandler(Namespace):
    @staticmethod
    def emit(user: User, event_name: str, data):
        sid = ChatUserAndSIDMapper.from_user_to_sid(user)
        emit(event_name, data, to=sid)

    @staticmethod
    def emit_sid(sid: str, event_name: str, data):
        emit(event_name, data, to=sid)

    @staticmethod
    def auth_user(data):
        try:
            user = AuthService.get_user_from_jwt_token(data["jwt_token"])
            if user is None:
                raise Unauthorized("Invalid Jwt")
            return user
        except Exception as e:
            raise Unauthorized("Invalid Jwt")

    def on_connect(self):
        sid = request.sid  # type: ignore
        print(f"socket chat client connected: {sid}")

    def on_disconnect(self):
        sid = request.sid  # type: ignore
        user = ChatUserAndSIDMapper.from_sid_to_user(sid)
        ChatUserAndSIDMapper.remove(user)
        print(f"socket chat client disconnected: {user.id} {user.email} {sid}")

    def on_login(self, data):
        user = ChatHandler.auth_user(data)
        sid = request.sid  # type: ignore
        ChatUserAndSIDMapper.add(user, sid)
        print(f"socket chat user logged in user={user.email} sid={sid}")
        self.emit(user, "login_resp", user.json())

    # retrieve chat history
    # request data json:
    # {
    #     "jwt_token": "USER-JWT-TOKEN",
    #     "to_user": 1,
    #     "page": 1,
    #     "limit": 20,
    #     "sort": 1,
    #     "order_by": "send_date",
    #     "search": null,
    # }
    def on_chat_list(self, data):
        user = ChatHandler.auth_user(data)

        # opts_dict: Dict[Any, Any] = {}
        # opts_dict["page"] = int(data["page"])
        # opts_dict["limit"] = int(data["limit"])
        # opts_dict["sort"] = int(data["sort"])
        # opts_dict["order_by"] = data["order_by"]

        # opts_dict["from_user_id"] = int(user.id)
        # opts_dict["to_user_id"] = int(data["to_user"])

        # opts_dict["search"] = data["search"] if hasattr(data, "search") else ""

        if data["to_user"] is None:
            self.emit(user, "error", {"error": "to_user is not set"})
            return None

        pagination_options = PaginationOptions(
            page=int(data["page"]),
            limit=int(data["limit"]),
            sort_by=str(data["sort"]),
            order_by=data["order_by"],
            search=data["search"] if "search" in data else "",
        )

        chat_history_pagination_options: ChatHistoryPaginationOptions = (
            ChatHistoryPaginationOptions.from_options(
                pagination_options,
                from_user_id=int(user.id),
                to_user_id=int(data["to_user"]),
            )
        )

        chat_history_result = ChatService.paginate_chat_history(
            chat_history_pagination_options
        )

        return chat_history_result.json()

    def on_chat_send(self, data):
        user = ChatHandler.auth_user(data)
        to_user_id = data["to_user"]
        message = data["message"]

        if to_user_id is None:
            self.emit(user, "error", {"error": "to_user is not set"})
            return

        if len(message) <= 0:
            raise BadRequest("Empty message!")

        from_user = UserService.find_by_id(user.id)
        if from_user is None:
            raise NotFound("From user not found!")

        to_user = UserService.find_by_id(to_user_id)
        if to_user is None:
            raise NotFound("To user not found!")

        chat = ChatService.send_chat(from_user, to_user, message, True, datetime.datetime.now())

        # send to self
        try:
            ChatHandler.emit(user, "chat_receive", chat.json())
        except Exception as err:
            print("socket on_chat_send error", err)

        # send to target user
        try:
            ChatHandler.emit(to_user, "chat_receive", chat.json())
        except Exception as _err:
            # print("error websocket emit chat_receive event. this is okay. user maybe offline", err)
            pass

        # update chat head
        # ChatService.update_chat_head(to_user, from_user)

        # return chat
        return

    def on_message(self, data):
        print("socket server received message: " + str(data))
