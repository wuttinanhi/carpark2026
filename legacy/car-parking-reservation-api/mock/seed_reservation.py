"""
seed reservation
"""

import time

from services.user_service import UserService


def seed_reservation():
    # print("Mocking reservation...")

    from datetime import datetime, timedelta

    from services.car_service import CarService
    from services.parking_lot_service import ParkingLotService
    from services.payment_service import PaymentService
    from services.reservation_service import ReservationService

    user = UserService.find_by_id(2)
    if user is None:
        raise Exception("User to create reservation not found")

    car_1 = CarService.find_by_id(1)
    if car_1 is None:
        raise Exception("Car to create reservation not found")

    parking_lot_1 = ParkingLotService.find_by_id(1)

    if parking_lot_1 is None:
        print("Parking lot to create reservation not found")
        raise Exception("Parking lot to create reservation not found")

    for i in range(1, 5):
        parking_date = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)

        # mock reservation
        reservation = ReservationService.create_reservation_wrapper(
            user, car_1, parking_lot_1, parking_date
        )

        # end created reservation from 1 to 3
        if i < 4:
            ReservationService.end_reservation(
                reservation, reservation.start_time + timedelta(hours=1)
            )

            # create invoice
            invoice = PaymentService.create_invoice_wrapper(
                reservation, "test invoice",
            )
            invoice.charge_amount = PaymentService.calculate_charge(
                reservation,
            )

            # update invoice
            PaymentService.update_invoice(invoice)
