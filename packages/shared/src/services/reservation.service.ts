import type { ApiClient } from "../client/api-client.js";
import type { MessageResponse } from "../types/common.js";
import type { PaginationOptions, PaginationResult } from "../types/pagination.js";
import type {
  CreateReservationDto,
  CreateReservationResponse,
  EndReservationResponse,
  ReservationRecord,
} from "../types/reservation.js";

/**
 * Service handling parking reservations for drivers and administrators.
 */
export class ReservationService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Lists reservations belonging to the authenticated user.
   * @param options Pagination, sorting, and search parameters.
   */
  public listMine(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<ReservationRecord>> {
    return this.client.get<PaginationResult<ReservationRecord>>(
      "/api/v1/reservations/",
      options,
    );
  }

  /**
   * Creates a new parking reservation for a car and available parking lot.
   * @param dto Reservation creation payload.
   */
  public create(
    dto: CreateReservationDto,
  ): Promise<CreateReservationResponse> {
    return this.client.post<CreateReservationResponse>(
      "/api/v1/reservations/",
      dto,
    );
  }

  /**
   * Ends an active reservation owned by the user and generates an invoice.
   * @param id Reservation ID.
   */
  public end(id: number): Promise<EndReservationResponse> {
    return this.client.post<EndReservationResponse>(
      `/api/v1/reservations/${id}/end/`,
    );
  }

  /**
   * Lists all reservations with pagination and search (admin only).
   * @param options Pagination, sorting, and search parameters.
   */
  public adminList(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<ReservationRecord>> {
    return this.client.get<PaginationResult<ReservationRecord>>(
      "/api/v1/admin/reservations/",
      options,
    );
  }

  /**
   * Ends any active reservation as an administrator and returns the invoice.
   * @param id Reservation ID.
   */
  public adminEnd(id: number): Promise<EndReservationResponse> {
    return this.client.post<EndReservationResponse>(
      `/api/v1/admin/reservations/${id}/end/`,
    );
  }

  /**
   * Deletes a reservation record as an administrator.
   * @param id Reservation ID.
   */
  public adminRemove(id: number): Promise<MessageResponse | void> {
    return this.client.delete<MessageResponse | void>(
      `/api/v1/admin/reservations/${id}/`,
    );
  }
}
