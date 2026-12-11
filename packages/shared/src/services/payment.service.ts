import type { ApiClient } from "../client/api-client.js";
import type { MessageResponse } from "../types/common.js";
import type { PaginationOptions, PaginationResult } from "../types/pagination.js";
import type {
  AdminUpdateInvoiceDto,
  Invoice,
  InvoiceWithUser,
  PayInvoiceResponse,
  PaymentLinkResponse,
  StripePublicKeyResponse,
} from "../types/payment.js";

/**
 * Service handling Stripe configuration, user invoice payments, and admin invoice updates.
 */
export class PaymentService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Fetches the configured Stripe publishable key for client checkout initialization.
   */
  public getStripePublicKey(): Promise<StripePublicKeyResponse> {
    return this.client.get<StripePublicKeyResponse>(
      "/api/v1/payments/stripe/public-key/",
    );
  }

  /**
   * Lists invoices belonging to the authenticated user.
   * @param options Pagination, sorting, and search parameters.
   */
  public listMyInvoices(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<InvoiceWithUser>> {
    return this.client.get<PaginationResult<InvoiceWithUser>>(
      "/api/v1/payments/invoices/",
      options,
    );
  }

  /**
   * Creates or retrieves a Stripe PaymentIntent client secret for an unpaid invoice.
   * @param id Invoice ID.
   */
  public payInvoice(id: number): Promise<PayInvoiceResponse> {
    return this.client.post<PayInvoiceResponse>(
      `/api/v1/payments/invoices/${id}/pay/`,
    );
  }

  /**
   * Lists all invoices with owner details (admin only).
   * @param options Pagination, sorting, and search parameters.
   */
  public adminListInvoices(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<InvoiceWithUser>> {
    return this.client.get<PaginationResult<InvoiceWithUser>>(
      "/api/v1/admin/payments/invoices/",
      options,
    );
  }

  /**
   * Updates an invoice's charge amount, status, or description (admin only).
   * @param id Invoice ID.
   * @param dto Updated invoice fields.
   */
  public adminUpdateInvoice(
    id: number,
    dto: AdminUpdateInvoiceDto,
  ): Promise<Invoice> {
    return this.client.patch<Invoice>(
      `/api/v1/admin/payments/invoices/${id}/`,
      dto,
    );
  }

  /**
   * Deletes an invoice record as an administrator.
   * @param id Invoice ID.
   */
  public adminRemoveInvoice(id: number): Promise<MessageResponse | void> {
    return this.client.delete<MessageResponse | void>(
      `/api/v1/admin/payments/invoices/${id}/`,
    );
  }

  /**
   * Creates a Stripe hosted Checkout payment link for an unpaid invoice (admin only).
   * @param id Invoice ID.
   * @param returnUrl Optional URL to redirect back to after payment or cancel.
   */
  public adminCreatePaymentLink(
    id: number,
    returnUrl?: string,
  ): Promise<PaymentLinkResponse> {
    return this.client.post<PaymentLinkResponse>(
      `/api/v1/admin/payments/invoices/${id}/payment-link/`,
      returnUrl ? { return_url: returnUrl } : undefined,
    );
  }
}
