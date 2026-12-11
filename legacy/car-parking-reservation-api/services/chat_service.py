"""
chat service
"""

from datetime import datetime

from werkzeug.exceptions import InternalServerError

from database.database import get_db_connector
from entities.chat import Chat, ChatHistoryPaginationOptions
from entities.chat_head import ChatHead
from entities.user import User
from pagination.pagination import PaginationOptions, PaginationResult, PaginationWrapper
from services.user_service import UserService


class ChatService:
    @staticmethod
    def __insert_chat(chat: Chat) -> Chat:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "INSERT INTO chats (from_user_id, to_user_id, message, send_date) VALUES (%s, %s, %s, %s)"
                val = (
                    chat.from_user_id,
                    chat.to_user_id,
                    chat.message,
                    chat.send_date.strftime("%Y-%m-%d %H:%M:%S"),
                )
                cursor.execute(sql, val)
                conn.commit()
                chat.id = cursor.lastrowid  # type: ignore
                return chat

    @staticmethod
    def __insert_chat_head(chat_head: ChatHead):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "INSERT INTO chat_heads (user_id, target_user_id, last_update_date) VALUES (%s, %s, %s)"
                val = (
                    chat_head.user_id,
                    chat_head.target_user_id,
                    chat_head.last_update_date,
                )
                cursor.execute(sql, val)
                conn.commit()
                # print("__insert_chat_head:", cursor._executed)

    @staticmethod
    def send_chat(
        from_user: User,
        to_user: User,
        message: str,
        update_chat_head=True,
        custom_time=datetime.now(),
    ) -> Chat:
        try:
            chat = Chat(from_user.id, to_user.id, message, custom_time)
            chat = ChatService.__insert_chat(chat)

            if update_chat_head:
                # print("ChatService send_chat update_chat_head =", update_chat_head)
                ChatService.update_chat_head(
                    to_user, from_user, custom_time=custom_time
                )

        except Exception as e:
            print(e)
            raise InternalServerError("Failed to send chat!")

        return chat

    @staticmethod
    def get_chat_head(user: User, to_user: User) -> ChatHead | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM chat_heads WHERE user_id = %s AND target_user_id = %s"
                val = (user.id, to_user.id)
                cursor.execute(sql, val)
                row = cursor.fetchone()
                if row is None:
                    return None
                else:
                    exists_chat_head = ChatHead.from_row(row)
                    return exists_chat_head

    @staticmethod
    def __update_chat_head(chat_head: ChatHead):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = """
                      UPDATE chat_heads
                      SET user_id          = %s,
                          target_user_id   = %s,
                          last_update_date = %s
                      WHERE id = %s \
                      """

                val = (
                    chat_head.user_id,
                    chat_head.target_user_id,
                    chat_head.last_update_date,
                    chat_head.id,
                )

                cursor.execute(sql, val)

                conn.commit()

                # print("__update_chat_head chat_head id", chat_head.id)
                # print("__update_chat_head chat_head last_update_date", chat_head.last_update_date)
                # # print("__update_chat_head\n\n", str(cursor._executed), "\n")
                # print("__update_chat_head rows affected:", cursor.rowcount)
                # print("\n")

    @staticmethod
    def __insert_or_update_chat_head(chat_head: ChatHead):
        exists_chat_head: ChatHead | None = None

        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                sql = "SELECT * FROM chat_heads WHERE user_id = %s AND target_user_id = %s"
                val = (chat_head.user_id, chat_head.target_user_id)
                cursor.execute(sql, val)
                row = cursor.fetchone()
                # print("__insert_or_update_chat_head row", row)
                if row is not None:
                    exists_chat_head = ChatHead.from_row(row)
                    # print("__insert_or_update_chat_head exists_chat_head id", exists_chat_head.id)

        if exists_chat_head is not None:
            chat_head.id = exists_chat_head.id
            ChatService.__update_chat_head(chat_head)
        else:
            ChatService.__insert_chat_head(chat_head)

    @staticmethod
    def update_chat_head(user_1: User, user_2: User, custom_time=datetime.now()):
        try:
            # exists_chat_head = ChatService.get_chat_head(user, from_user)

            # if exists_chat_head is not None:
            #     exists_chat_head.last_update_date = custom_time
            #     ChatService.__update_chat_head(exists_chat_head)
            # else:
            #     new_chat_head = ChatHead(user.id, from_user.id, custom_time)
            #     ChatService.__insert_chat_head(new_chat_head)

            chat_head_user_1_to_user_2 = ChatHead(
                user_id=user_1.id,
                target_user_id=user_2.id,
                last_update_date=custom_time,
            )
            ChatService.__insert_or_update_chat_head(chat_head_user_1_to_user_2)

            chat_head_user_2_to_user_1 = ChatHead(
                user_id=user_2.id,
                target_user_id=user_1.id,
                last_update_date=custom_time,
            )
            ChatService.__insert_or_update_chat_head(chat_head_user_2_to_user_1)
        except Exception as e:
            print("update_chat_head->error", e)
            raise InternalServerError("Failed to update chat head!")

    @staticmethod
    def get_last_chat_message(from_user: User, to_user: User) -> Chat | None:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                query_connector = """
                                  SELECT *
                                  FROM chats
                                  WHERE (from_user_id = %s AND to_user_id = %s)
                                     OR (from_user_id = %s AND to_user_id = %s)
                                  ORDER BY id DESC LIMIT 1 \
                                  """

                cursor.execute(
                    query_connector,
                    (from_user.id, to_user.id, to_user.id, from_user.id),
                )

                row = cursor.fetchone()
                if row is None:
                    return None

                chat = Chat.from_row(row)
                return chat

    @staticmethod
    def paginate_chat_history(
        opts: ChatHistoryPaginationOptions,
    ) -> PaginationResult[Chat]:
        try:
            from_user = UserService.find_by_id(opts.from_user_id)
            if from_user is None:
                raise InternalServerError("From user not found!")

            to_user = UserService.find_by_id(opts.to_user_id)
            if to_user is None:
                raise InternalServerError("To user not found!")

            allowed_fields = {
                "id": "id",
                "send_date": "send_date",
                "from_user_id": "from_user_id",
                "to_user_id": "to_user_id",
                "message": "message",
            }

            base_sql = "SELECT * FROM chats"
            wrapper = PaginationWrapper(base_sql, Chat.from_row, allowed_fields, "id")

            # Add WHERE clause for chat between users
            where_clause = """
                (from_user_id = %(from_user_id)s AND to_user_id = %(to_user_id)s) OR (from_user_id = %(to_user_id)s AND to_user_id = %(from_user_id)s)
            """
            wrapper.add_where(
                where_clause, {"from_user_id": from_user.id, "to_user_id": to_user.id}
            )

            result = wrapper.execute(opts)

            return result

        except Exception as e:
            print(f"Failed to retrieve chat history: {e}")
            raise InternalServerError("Failed to retrieve chat history!")

    @staticmethod
    def paginate_chat_head(
        user: User, pagination_options: PaginationOptions
    ) -> PaginationResult[ChatHead]:

        # custom mapper for PaginationWrapper
        def custom_mapper(row: dict) -> ChatHead | None:

            # print("custom_mapper", row)
            chat_head = ChatHead.from_row(row)
            # print("list_chat_head->chat_head", chat_head)

            from_user = UserService.find_by_id(chat_head.user_id)
            if from_user is None:
                print("paginate_chat_head->custom_mapper: from_user is None")
                return None

            # to_user = UserService.find_by_id(chat_head.target_user_id)
            # if to_user is None:
            #     print("paginate_chat_head->custom_mapper: to_user is None")
            #     return None

            target_user = UserService.find_by_id(chat_head.target_user_id)
            if target_user is None:
                print("paginate_chat_head->custom_mapper: target_user is None")
                # return None

            new_obj: ChatHead = chat_head

            last_chat = ChatService.get_last_chat_message(from_user, target_user)

            if last_chat is not None:
                new_obj.last_chat = last_chat
            else:
                new_obj.last_chat = None

            if target_user is not None:
                new_obj.target_user = target_user
            else:
                new_obj.target_user = None

            return new_obj

        allowed_fields = {
            "id": "id",
            "user_id": "user_id",
            "target_user_id": "target_user_id",
            "last_update_date": "last_update_date",
        }

        base_sql = "SELECT * FROM chat_heads"
        wrapper = PaginationWrapper(base_sql, custom_mapper, allowed_fields, "id")

        # Add WHERE clause for user's chat heads
        # where_clause = "(user_id = %(user_id)s) OR (target_user_id = %(user_id)s)"
        where_clause = "(user_id = %(user_id)s)"
        wrapper.add_where(where_clause, {"user_id": user.id})

        result = wrapper.execute(pagination_options)

        return result
