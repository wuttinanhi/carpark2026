import type {
  PaginationOptions,
  PaginationResult,
} from "../types/pagination.js";
import type {
  IInvoice,
  InvoiceWithUser,
  IUpdateInvoice,
} from "../types/payment.js";
import { FetcherWrapper } from "./fetcher-wrapper.js";

export class PaymentService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  adminPagination(
    opts: PaginationOptions
  ): Promise<PaginationResult<IInvoice>> {
    return this.fetcher.paginate("/payment/admin/list", opts);
  }

  adminUpdateInvoice(data: IUpdateInvoice) {
    return this.fetcher.patch("/payment/admin/update", data);
  }

  async getStripePublicKey(): Promise<{ key: string }> {
    return this.fetcher.get("/payment/stripe/public_key");
  }

  async listInvoice(
    query: PaginationOptions
  ): Promise<PaginationResult<InvoiceWithUser>> {
    return this.fetcher.paginate("/payment/invoice/list", query);
  }

  async payInvoice(invoiceId: number) {
    const body = { id: invoiceId };
    return this.fetcher.post("/payment/invoice/pay", body);
  }
}
