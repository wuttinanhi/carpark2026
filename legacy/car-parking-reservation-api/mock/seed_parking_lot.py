"""
seed parking lot
"""


def seed_parking_lot():
    from services.parking_lot_service import ParkingLotService

    # print("Mocking parking lot...")

    for building in range(1, 2):
        for floor in range(1, 3):
            for lot in range(1, 5):
                ParkingLotService.create_wrapper(
                    f"Building {building} Floor {floor} Lot {lot}", True
                )
