"""
payment service
"""

import os
import uuid
from datetime import datetime

import stripe
from MySQLdb import MySQLError
from werkzeug.exceptions import BadRequest, InternalServerError, NotFound

from database.database import get_db_connector
from entities.payment import (Invoice, InvoicePaginationOptions, InvoiceStatus,
                              InvoiceWithUserModel)
from entities.reservation import Reservation
from entities.user import User
from pagination.pagination import (PaginationOptions, PaginationResult,
                                   PaginationWrapper)
from services.settings_service import SettingService
from services.user_service import UserService


class PaymentService:
    STRIPE_PUBLIC_KEY: str
    STRIPE_SECRET_KEY: str
    STRIPE_WEBHOOK_SECRET: str

    @staticmethod
    def setup_payment():
        print("Running PaymentService.setup_payment")
        PaymentService.STRIPE_PUBLIC_KEY = os.getenv("STRIPE_PUBLIC_KEY")
        if PaymentService.STRIPE_PUBLIC_KEY is None or PaymentService.STRIPE_PUBLIC_KEY.strip() == "":
            raise InternalServerError("env STRIPE_PUBLIC_KEY is not set")

        PaymentService.STRIPE_SECRET_KEY = os.getenv("STRIPE_SECRET_KEY")
        if PaymentService.STRIPE_SECRET_KEY is None or PaymentService.STRIPE_SECRET_KEY.strip() == "":
            raise InternalServerError("env STRIPE_SECRET_KEY is not set")

        PaymentService.STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET")
        if PaymentService.STRIPE_WEBHOOK_SECRET is None or PaymentService.STRIPE_WEBHOOK_SECRET.strip() == "":
            raise InternalServerError("env STRIPE_WEBHOOK_SECRET is not set")

        # PaymentService.STRIPE_PUBLIC_KEY = PaymentService.STRIPE_PUBLIC_KEY  # type: ignore
        # PaymentService.STRIPE_SECRET_KEY = PaymentService.STRIPE_SECRET_KEY  # type: ignore
        # PaymentService.STRIPE_WEBHOOK_SECRET = PaymentService.STRIPE_WEBHOOK_SECRET  # type: ignore

        stripe.api_key = PaymentService.STRIPE_SECRET_KEY  # type: ignore

    @staticmethod
    def calculate_charge(reservation: Reservation) -> float:
        setting = SettingService.get_settings()

        start_time: datetime = reservation.start_time  # type: ignore
        end_time: datetime = reservation.end_time  # type: ignore

        diff = end_time - start_time
        hour = divmod(diff.total_seconds(), 3600)[0]

        charge = 0

        if hour < 0:
            charge = setting.charge_within_hour
        if hour >= 1:
            charge = setting.charge_more_than_a_hour * hour
        if hour >= 24:
            day = round(hour / 24)
            charge = setting.charge_more_than_a_day * day

        return charge

    @staticmethod
    def __create_invoice(invoice: Invoice) -> Invoice:
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                try:
                    query = """
                        INSERT INTO invoices 
                            (user_id, reservation_id, invoice_uuid, create_date, stripe_payment_intent_id, charge_amount, status, description)
                        VALUES 
                            (%s, %s, %s, %s, %s, %s, %s, %s)
                    """

                    new_invoice_uuid = str(uuid.uuid4())

                    # print("Creating invoice with UUID: ", new_invoice_uuid)

                    values = (
                        invoice.user_id,
                        invoice.reservation_id,
                        new_invoice_uuid,
                        invoice.create_date,
                        invoice.stripe_payment_intent_id,
                        invoice.charge_amount,
                        str(invoice.status),
                        invoice.description,
                    )

                    cursor.execute(query, values)
                    conn.commit()

                    invoice.id = cursor.lastrowid  # type: ignore
                    invoice.invoice_uuid = new_invoice_uuid

                    return invoice
                except MySQLError as db_error:
                    # Connection automatically rolls back due to the 'with' block
                    print(f"Database error creating invoice: {db_error}")
                    raise InternalServerError("Failed to create invoice!")
                except Exception as e:
                    print(f"Unexpected error creating invoice: {e}")
                    raise InternalServerError("Failed to create invoice!")

    @staticmethod
    def create_invoice_wrapper(reservation: Reservation, description="") -> Invoice:
        charge_amount = PaymentService.calculate_charge(reservation)

        invoice = Invoice(
            reservation.user_id,
            reservation.id,
            charge_amount,
            datetime.now(),
            InvoiceStatus.UNPAID,
            description,
        )

        # if charge amount is 0 set to paid
        if charge_amount <= 0:
            invoice.status = InvoiceStatus.PAID

        invoice = PaymentService.__create_invoice(invoice)

        return invoice

    @staticmethod
    def update_invoice(invoice: Invoice):
        with get_db_connector() as conn:
            with conn.cursor(dictionary=True) as cursor:
                try:
                    # print("Updating invoice: ", invoice, "uuid=", invoice.invoice_uuid)

                    query = """
                        UPDATE invoices 
                        SET 
                            user_id = %s, 
                            reservation_id = %s, 
                            invoice_uuid = %s,
                            create_date = %s, 
                            stripe_payment_intent_id = %s, 
                            charge_amount = %s, 
                            status = %s, 
                            description = %s
                        WHERE id = %s
                    """

                    values = (
                        invoice.user_id,
                        invoice.reservation_id,
                        invoice.invoice_uuid,
                        invoice.create_date,
                        invoice.stripe_payment_intent_id,
                        invoice.charge_amount,
                        str(invoice.status),
                        invoice.description,
                        invoice.id,
                    )

                    cursor.execute(query, values)
                    conn.commit()

                    # Optional: Check if any rows were actually updated
                    # if cursor.rowcount == 0:
                    #     print(f"No invoice found with ID: {invoice.id}")
                    #     raise NotFound(f"Invoice with ID {invoice.id} not found")
                except MySQLError as db_error:
                    # Connection automatically rolls back due to the 'with' block
                    print(f"Database error updating invoice: {db_error}")
                    raise InternalServerError("Failed to updating invoice!")
                except Exception as e:
                    print(f"Unexpected error updating invoice: {e}")
                    raise InternalServerError("Failed to update invoice!")

    @staticmethod
    def get_invoice_by_id(id: int) -> Invoice:
        with get_db_connector() as connection:
            with connection.cursor(dictionary=True) as cursor:
                try:
                    query = """
                    SELECT 
                        id, user_id, reservation_id, invoice_uuid, create_date, 
                        stripe_payment_intent_id, charge_amount, 
                        status, description
                    FROM invoices 
                    WHERE id = %s
                    """

                    cursor.execute(query, (id,))
                    result = cursor.fetchone()

                    if result is None:
                        raise NotFound(f"Invoice with ID {id} not found")

                    # Create and return Invoice object
                    invoice = Invoice.from_row(result)

                    return invoice
                except MySQLError as db_error:
                    print(f"Database error retrieving invoice: {db_error}")
                    raise InternalServerError("Failed to retrieve invoice!")
                except Exception as e:
                    print(f"Unexpected error retrieving invoice: {e}")
                    raise InternalServerError("Failed to retrieve invoice!")

    @staticmethod
    def get_invoice_by_reservation(reservation: Reservation) -> Invoice:
        with get_db_connector() as connection:
            with connection.cursor(dictionary=True) as cursor:
                try:
                    query = """
                    SELECT 
                        id, user_id, reservation_id, invoice_uuid, create_date, 
                        stripe_payment_intent_id, charge_amount, status, description
                    FROM invoices 
                    WHERE reservation_id = %s
                    """

                    cursor.execute(query, (reservation.id,))
                    result = cursor.fetchone()

                    if result is None:
                        raise NotFound(f"Invoice with ID {id} not found")

                    # Create and return Invoice object
                    invoice = Invoice.from_row(result)

                    return invoice
                except MySQLError as db_error:
                    print(f"Database error retrieving invoice: {db_error}")
                    raise InternalServerError("Failed to retrieve invoice!")
                except Exception as e:
                    print(f"Unexpected error retrieving invoice: {e}")
                    raise InternalServerError("Failed to retrieve invoice!")

    @staticmethod
    def create_stripe_pay_intent(invoice: Invoice) -> stripe.PaymentIntent:
        charge_amount = invoice.charge_amount

        if invoice.status != InvoiceStatus.UNPAID:
            raise BadRequest("Invoice status invalid!")

        if charge_amount < 10:
            raise BadRequest("Minimum charge is 10!")

        intent = stripe.PaymentIntent.create(
            amount=round(charge_amount * 100),
            currency="thb",
            payment_method_types=["card"],
            metadata={
                "invoice_id": str(invoice.id),
                "invoice_uuid": invoice.invoice_uuid,
                "user_id": str(invoice.user_id),
                "reservation_id": str(invoice.reservation_id),
                "charge_amount": str(invoice.charge_amount),
                "create_date": invoice.create_date.isoformat(),
            },
        )

        invoice.stripe_payment_intent_id = intent.get("id")  # type: ignore
        PaymentService.update_invoice(invoice)

        return intent  # type: ignore

    @staticmethod
    def get_invoice_by_stripe_payment_intent_id(
        stripe_payment_intent_id: int,
    ) -> Invoice | None:
        with get_db_connector() as connection:
            with connection.cursor(dictionary=True) as cursor:
                try:
                    query = """
                    SELECT 
                        id, user_id, reservation_id, invoice_uuid, create_date, 
                        stripe_payment_intent_id, charge_amount, 
                        status, description
                    FROM invoices 
                    WHERE stripe_payment_intent_id = %s
                    """

                    cursor.execute(query, (stripe_payment_intent_id,))
                    result = cursor.fetchone()

                    if result is None:
                        # raise NotFound(
                        #     f"Invoice with stripe_payment_intent_id {stripe_payment_intent_id} not found"
                        # )
                        return None

                    # Create and return Invoice object
                    invoice = Invoice.from_row(result)

                    return invoice
                except MySQLError as db_error:
                    print(f"Database error retrieving invoice by stripe id: {db_error}")
                    raise InternalServerError("Failed to retrieve invoice!")
                except Exception as e:
                    print(f"Unexpected error retrieving invoice by stripe id: {e}")
                    raise InternalServerError(
                        "Failed to retrieve invoice by stripe id!"
                    )

    @staticmethod
    def pagination_invoice(
        pagination_options: InvoicePaginationOptions,
    ) -> PaginationResult[InvoiceWithUserModel]:
        base_sql = """
            SELECT  
                invoices.id, invoices.user_id, invoices.reservation_id, invoices.invoice_uuid, invoices.create_date, 
                invoices.stripe_payment_intent_id, invoices.charge_amount, invoices.status, invoices.description,
                
                users.id AS users_id, users.email AS users_email, 
                users.password AS users_password, users.username AS users_username, 
                users.firstname AS users_firstname, users.lastname AS users_lastname, 
                users.phone_number AS users_phone_number, users.citizen_id AS users_citizen_id
            FROM invoices
            LEFT JOIN users ON invoices.user_id = users.id
        """

        allowed_fields = {
            "id": "invoices.id",
            "reservation_id": "invoices.reservation_id",
            "invoice_uuid": "invoices.invoice_uuid",
            "charge_amount": "invoices.charge_amount",
            "create_date": "invoices.create_date",
            "status": "invoices.status",
            "stripe_payment_intent_id": "invoices.stripe_payment_intent_id",
            "description": "invoices.description",
            "user_id": "users.id",
            "email": "users.email",
            "username": "users.username",
            "firstname": "users.firstname",
            "lastname": "users.lastname",
            "phone_number": "users.phone_number",
            "citizen_id": "users.citizen_id",
        }

        # Execute with total
        def custom_mapper(row: dict) -> InvoiceWithUserModel:
            invoice = Invoice.from_row(row)
            user = User(
                email=row["users_email"],
                password="OMITTED",
                username=row["users_username"],
                firstname=row["users_firstname"],
                lastname=row["users_lastname"],
                phone_number=row["users_phone_number"],
                citizen_id=row["users_citizen_id"],
            )
            user.id = row["users_id"]
            return InvoiceWithUserModel(invoice, user)

        wrapper = PaginationWrapper(base_sql, custom_mapper, allowed_fields, "id")

        # Add WHERE clause based on user filter
        if pagination_options.user is None:
            # Admin view - search across all fields
            search_clause = """
                (
                    CONVERT(invoices.id, CHAR) LIKE %(search)s OR
                    CONVERT(invoices.reservation_id, CHAR) LIKE %(search)s OR
                    CONVERT(invoices.invoice_uuid, CHAR) LIKE %(search)s OR
                    CONVERT(invoices.charge_amount, CHAR) LIKE %(search)s OR
                    CONVERT(invoices.create_date, CHAR(50)) LIKE %(search)s OR
                    CONVERT(invoices.status, CHAR) LIKE %(search)s OR
                    CONVERT(invoices.stripe_payment_intent_id, CHAR) LIKE %(search)s OR
                    CONVERT(invoices.description, CHAR) LIKE %(search)s OR
                    CONVERT(users.id, CHAR) LIKE %(search)s OR
                    CONVERT(users.email, CHAR) LIKE %(search)s OR
                    CONVERT(users.username, CHAR) LIKE %(search)s OR
                    CONVERT(users.firstname, CHAR) LIKE %(search)s OR
                    CONVERT(users.lastname, CHAR) LIKE %(search)s OR
                    CONVERT(users.phone_number, CHAR) LIKE %(search)s OR
                    CONVERT(users.citizen_id, CHAR) LIKE %(search)s
                )
            """
            wrapper.add_where(
                search_clause, {"search": f"%{pagination_options.search}%"}
            )
        else:
            # User view - filter by user ID
            wrapper.add_where(
                "(users.id = %(user_id)s)", {"user_id": pagination_options.user.id}
            )

        result = wrapper.execute(pagination_options)

        return result

    @staticmethod
    def get_invoice_unpaid() -> list[Invoice]:
        with get_db_connector() as connection:
            with connection.cursor(dictionary=True) as cursor:
                try:
                    query = """
                    SELECT 
                        id, user_id, reservation_id, invoice_uuid, create_date, 
                        stripe_payment_intent_id, charge_amount, 
                        status, description
                    FROM invoices 
                    WHERE status = %s
                    """

                    cursor.execute(query, (str(InvoiceStatus.UNPAID),))
                    results = cursor.fetchall()

                    invoices: list[Invoice] = []

                    for result in results:
                        invoice = Invoice.from_row(result)
                        invoices.append(invoice)

                    return invoices
                except MySQLError as db_error:
                    print(f"Database error retrieving unpaid invoices: {db_error}")
                    raise InternalServerError("Failed to retrieve unpaid invoices!")
                except Exception as e:
                    print(f"Unexpected error retrieving unpaid invoices: {e}")
                    raise InternalServerError("Failed to retrieve unpaid invoices!")

    @staticmethod
    def get_stripe_payment_intent_from_invoice(
        invoice: Invoice,
    ) -> stripe.PaymentIntent | None:
        if (
            invoice.stripe_payment_intent_id is None
            or invoice.stripe_payment_intent_id.strip() == ""
        ):
            # raise BadRequest("Invoice stripe_payment_intent_id is not set")
            return None

        intent = stripe.PaymentIntent.retrieve(invoice.stripe_payment_intent_id)

        return intent  # type: ignore

    @staticmethod
    def handle_stripe_payment_intent(invoice: Invoice, intent: stripe.PaymentIntent):
        # invoice = PaymentService.get_invoice_by_stripe_payment_intent_id(intent["id"])

        if invoice and intent["status"] == "succeeded":
            invoice.status = InvoiceStatus.PAID
            PaymentService.update_invoice(invoice)
            print(f"handle_stripe_payment_intent: invoice {invoice.id} marked as PAID.")
        # else:
        #     raise NotFound("handle_stripe_payment: Invoice not found!")
