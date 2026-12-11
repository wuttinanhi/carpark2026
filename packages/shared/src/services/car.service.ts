import type { ApiClient } from "../client/api-client.js";
import type {
  AdminCreateCarDto,
  AdminUpdateCarDto,
  Car,
  CreateCarDto,
  UpdateCarDto,
} from "../types/car.js";
import type { MessageResponse } from "../types/common.js";
import type { PaginationOptions, PaginationResult } from "../types/pagination.js";

/**
 * Service handling driver and administrator vehicle management.
 */
export class CarService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Lists vehicles owned by the authenticated user.
   * @param options Pagination, sorting, and search parameters.
   */
  public listMine(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<Car>> {
    return this.client.get<PaginationResult<Car>>("/api/v1/cars/", options);
  }

  /**
   * Registers a new vehicle for the authenticated user.
   * @param dto Vehicle details.
   */
  public create(dto: CreateCarDto): Promise<Car> {
    return this.client.post<Car>("/api/v1/cars/", dto);
  }

  /**
   * Updates one of the authenticated user's vehicles.
   * @param id Vehicle ID.
   * @param dto Updated vehicle details.
   */
  public update(id: number, dto: UpdateCarDto): Promise<Car> {
    return this.client.patch<Car>(`/api/v1/cars/${id}/`, dto);
  }

  /**
   * Removes one of the authenticated user's vehicles.
   * @param id Vehicle ID.
   */
  public remove(id: number): Promise<MessageResponse | void> {
    return this.client.delete<MessageResponse | void>(`/api/v1/cars/${id}/`);
  }

  /**
   * Looks up a vehicle and its shareable owner profile by license plate.
   * @param licensePlate Exact or partial license plate query.
   */
  public searchByLicensePlate(licensePlate: string): Promise<Car> {
    return this.client.get<Car>("/api/v1/cars/search/", {
      license_plate: licensePlate,
    });
  }

  /**
   * Lists all vehicles with pagination and search (admin only).
   * @param options Pagination, sorting, and search parameters.
   */
  public adminList(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<Car>> {
    return this.client.get<PaginationResult<Car>>(
      "/api/v1/admin/cars/",
      options,
    );
  }

  /**
   * Creates a vehicle assigned to a specified owner (admin only).
   * @param dto Admin vehicle creation payload.
   */
  public adminCreate(dto: AdminCreateCarDto): Promise<Car> {
    return this.client.post<Car>("/api/v1/admin/cars/", dto);
  }

  /**
   * Updates any vehicle's details or owner assignment (admin only).
   * @param id Vehicle ID.
   * @param dto Admin vehicle update payload.
   */
  public adminUpdate(id: number, dto: AdminUpdateCarDto): Promise<Car> {
    return this.client.patch<Car>(`/api/v1/admin/cars/${id}/`, dto);
  }

  /**
   * Deletes any vehicle (admin only).
   * @param id Vehicle ID.
   */
  public adminRemove(id: number): Promise<MessageResponse | void> {
    return this.client.delete<MessageResponse | void>(
      `/api/v1/admin/cars/${id}/`,
    );
  }
}
