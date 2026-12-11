import type {
  PaginationOptions,
  PaginationResult,
} from "../types/pagination.js";
import type {
  CreateReservationDto,
  CreateReservationResponse,
  IEndReservationResponse,
  IReservationRecord,
} from "../types/reservation.js";
import { FetcherWrapper } from "./fetcher-wrapper.js";

export class ReservationService {
  private fetcher: FetcherWrapper;

  constructor(fetcher: FetcherWrapper) {
    this.fetcher = fetcher;
  }

  adminPagination(
    opts: PaginationOptions
  ): Promise<PaginationResult<IReservationRecord>> {
    return this.fetcher.paginate("/reservation/admin/list", opts);
  }

  adminEndReservation(id: number, createInvoice: boolean) {
    return this.fetcher.delete(`/reservation/admin/end`, {
      id: id,
      create_invoice: createInvoice,
    });
  }

  public async createReservation(
    data: CreateReservationDto
  ): Promise<CreateReservationResponse> {
    return this.fetcher.post("/reservation/create", data);
  }

  public async listReservation(
    query: any // Replace 'any' with the correct type if available
  ): Promise<PaginationResult<IReservationRecord>> {
    return this.fetcher.get("/reservation/list", query);
  }

  public async endReservation(id: number): Promise<IEndReservationResponse> {
    return this.fetcher.delete("/reservation/end", { id });
  }
}
