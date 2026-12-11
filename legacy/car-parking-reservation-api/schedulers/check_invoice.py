import sys
from datetime import datetime

from services.payment_service import PaymentService


def check_invoice():
    unpaid_invoices = PaymentService.get_invoice_unpaid()

    current_time = datetime.now().strftime("%Y/%m/%d %H:%M:%S")
    print("================= Checking Invoices ================")
    print("Current time:", current_time)

    if "pytest" in sys.modules:
        print("IN TEST ENV")
        return

    if PaymentService.STRIPE_PUBLIC_KEY is None or PaymentService.STRIPE_PUBLIC_KEY.strip() == "":
        print("env STRIPE_PUBLIC_KEY is not set!")
        return

    if PaymentService.STRIPE_SECRET_KEY is None or PaymentService.STRIPE_SECRET_KEY.strip() == "":
        print("env STRIPE_SECRET_KEY is not set!")
        return

    for invoice in unpaid_invoices:
        print("Checking invoice", invoice.id, invoice.create_date, invoice.status)

        # if invoice created more than 15 minutes ago
        # and still unpaid
        # then cancel it
        # if (
        #     datetime.datetime.now() - invoice.create_date
        # ).total_seconds() > 15 * 60 and invoice.status == InvoiceStatus.UNPAID:
        #     invoice.status = InvoiceStatus.CANCELED
        #     PaymentService.update_invoice(invoice)
        #     app.logger.info(f"Invoice {invoice.id} cancelled due to timeout.")

        # check stripe payment intent status
        if invoice.stripe_payment_intent_id is None:
            print(f"Invoice {invoice.id} has no stripe payment intent id.")
            continue

        payment_intent = PaymentService.get_stripe_payment_intent_from_invoice(invoice)

        if payment_intent is None:
            print(
                f"Invoice {invoice.id} stripe payment intent not found on stripe server."
            )
            continue

        print(
            "check_invoice: intent[id]=",
            payment_intent["id"],
            "intent[status]=",
            payment_intent["status"],
        )

        PaymentService.handle_stripe_payment_intent(invoice, payment_intent)

    if len(unpaid_invoices) == 0:
        print("No unpaid invoices found.")

    print("====================================================")
