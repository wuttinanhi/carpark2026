"""
seed car
"""


def seed_car():
    from services.car_service import CarService
    from services.user_service import UserService

    # print("Mocking car...")
    # get basic user
    user: User = UserService.find_by_id(2)  # type: ignore

    # mock user car
    CarService.create(user, "A-11111", "Tesla Car")
    CarService.create(user, "A-22222", "Starship Rocket")
    CarService.create(user, "A-33333", "Falcon Nine Rocket")
