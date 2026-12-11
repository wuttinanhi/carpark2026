import type { ApiClient } from "../client/api-client.js";
import type { MessageResponse } from "../types/common.js";
import type { PaginationOptions, PaginationResult } from "../types/pagination.js";
import type {
  CreateParkingLotDto,
  ParkingLotAvailable,
  ParkingLotDetail,
  UpdateParkingLotDto,
} from "../types/parking-lot.js";

/**
 * Service handling parking lot availability queries and admin lot management.
 */
export class ParkingLotService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Lists currently open and unoccupied parking lots available for reservation.
   */
  public listAvailable(): Promise<ParkingLotAvailable[]> {
    return this.client.get<ParkingLotAvailable[]>(
      "/api/v1/parking-lots/available/",
    );
  }

  /**
   * Lists all parking lots with live occupancy details (admin only).
   * @param options Pagination, sorting, and search parameters.
   */
  public adminList(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<ParkingLotDetail>> {
    return this.client.get<PaginationResult<ParkingLotDetail>>(
      "/api/v1/admin/parking-lots/",
      options,
    );
  }

  /**
   * Creates a new parking lot (admin only).
   * @param dto Parking lot creation payload.
   */
  public adminCreate(dto: CreateParkingLotDto): Promise<ParkingLotDetail> {
    return this.client.post<ParkingLotDetail>(
      "/api/v1/admin/parking-lots/",
      dto,
    );
  }

  /**
   * Updates an existing parking lot (admin only).
   * @param id Parking lot ID.
   * @param dto Parking lot update payload.
   */
  public adminUpdate(
    id: number,
    dto: UpdateParkingLotDto,
  ): Promise<ParkingLotDetail> {
    return this.client.patch<ParkingLotDetail>(
      `/api/v1/admin/parking-lots/${id}/`,
      dto,
    );
  }

  /**
   * Deletes an unoccupied parking lot (admin only).
   * @param id Parking lot ID.
   */
  public adminRemove(id: number): Promise<MessageResponse | void> {
    return this.client.delete<MessageResponse | void>(
      `/api/v1/admin/parking-lots/${id}/`,
    );
  }
}
