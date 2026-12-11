import type { InvoiceStatus } from "../enums/invoice-status.enum.js";
import type { UserShareable } from "./user.js";

/**
 * Billing invoice generated when a reservation ends.
 */
export interface Invoice {
  id: number;
  invoice_uuid: string;
  user_id: number;
  reservation_id: number;
  create_date: string;
  charge_amount: number;
  status: InvoiceStatus;
  description: string;
}

/**
 * Invoice paired with shareable owner details.
 */
export interface InvoiceWithUser {
  invoice: Invoice;
  user: UserShareable;
}

/**
 * Response containing the Stripe publishable key.
 */
export interface StripePublicKeyResponse {
  key: string;
}

/**
 * Response containing the Stripe PaymentIntent client secret for checkout.
 */
export interface PayInvoiceResponse {
  stripe_client_secret: string;
}

/**
 * Response containing a Stripe hosted Checkout URL for paying an invoice.
 */
export interface PaymentLinkResponse {
  url: string;
}

/**
 * Payload for an administrator updating an invoice.
 */
export interface AdminUpdateInvoiceDto {
  charge_amount: number;
  status: InvoiceStatus;
  description: string;
}
