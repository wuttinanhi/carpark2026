import type { ApiClient } from "../client/api-client.js";
import type { MessageResponse } from "../types/common.js";
import type { PaginationOptions, PaginationResult } from "../types/pagination.js";
import type { UpdateUserDto, UserFull, UserShareable } from "../types/user.js";

/**
 * Service handling user profile retrieval, updates, and admin user management.
 */
export class UserService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Fetches the authenticated user's full profile.
   */
  public getMe(): Promise<UserFull> {
    return this.client.get<UserFull>("/api/v1/users/me/");
  }

  /**
   * Updates the authenticated user's profile.
   * @param dto Updated profile fields.
   */
  public updateMe(dto: UpdateUserDto): Promise<UserFull> {
    return this.client.patch<UserFull>("/api/v1/users/me/", dto);
  }

  /**
   * Fetches shareable public profile details for a user by ID.
   * @param id Target user ID.
   */
  public getById(id: number): Promise<UserShareable> {
    return this.client.get<UserShareable>(`/api/v1/users/${id}/`);
  }

  /**
   * Searches and paginates all user accounts (admin only).
   * @param options Pagination, sorting, and search parameters.
   */
  public adminSearch(
    options?: Partial<PaginationOptions>,
  ): Promise<PaginationResult<UserFull>> {
    return this.client.get<PaginationResult<UserFull>>(
      "/api/v1/admin/users/",
      options,
    );
  }

  /**
   * Updates a user's profile fields as an administrator.
   * @param id Target user ID.
   * @param dto Updated user profile fields.
   */
  public adminUpdate(id: number, dto: UpdateUserDto): Promise<UserFull> {
    return this.client.patch<UserFull>(`/api/v1/admin/users/${id}/`, dto);
  }

  /**
   * Deletes a user account as an administrator.
   * @param id Target user ID.
   */
  public adminRemove(id: number): Promise<MessageResponse | void> {
    return this.client.delete<MessageResponse | void>(
      `/api/v1/admin/users/${id}/`,
    );
  }
}
