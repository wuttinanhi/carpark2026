"""
chat seed
"""

from datetime import datetime, timedelta


def seed_chat():
    # print("Mocking chat...")

    from entities.user import User
    from services.chat_service import ChatService
    from services.user_service import UserService

    # create user
    user_2: User = UserService.find_by_id(2)  # type: ignore
    user_3: User = UserService.find_by_id(3)  # type: ignore
    user_4: User = UserService.find_by_id(4)  # type: ignore

    base_time = datetime(2025, 1, 1, 1, 0, 0)

    # mock dummy chat

    # Adam -> bobbie
    ChatService.send_chat(
        user_2,
        user_3,
        "Hello Bobbie!",
        True,
        custom_time=base_time,
    )
    ChatService.send_chat(
        user_3,
        user_2,
        "Hi Adam!",
        True,
        custom_time=base_time + timedelta(minutes=1),
    )
    ChatService.send_chat(
        user_2,
        user_3,
        "Can you move your car?",
        True,
        custom_time=base_time + timedelta(minutes=2),
    )
    ChatService.send_chat(
        user_3,
        user_2,
        "Sure!",
        True,
        custom_time=base_time + timedelta(minutes=3),
    )

    # bobbie -> charlie
    ChatService.send_chat(
        user_3,
        user_4,
        "Hi Charlie!",
        True,
        custom_time=base_time + timedelta(minutes=4),
    )
    ChatService.send_chat(
        user_4,
        user_3,
        "Hello Bobbie!",
        True,
        custom_time=base_time + timedelta(minutes=5),
    )

    # Adam -> charlie
    ChatService.send_chat(
        user_2,
        user_4,
        "Hello Charlie!",
        True,
        custom_time=base_time + timedelta(minutes=6),
    )
    ChatService.send_chat(
        user_4,
        user_2,
        "Hi Adam!",
        True,
        custom_time=base_time + timedelta(minutes=7),
    )


if __name__ == "__main__":
    pass
