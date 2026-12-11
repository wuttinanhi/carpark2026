import type { ApiClient } from "../client/api-client.js";
import type {
  AdminChangePasswordDto,
  ChangePasswordDto,
  LoginDto,
  LoginResponse,
  RefreshResponse,
  RegisterDto,
} from "../types/auth.js";
import type { MessageResponse } from "../types/common.js";

/**
 * Service handling authentication, token persistence, and password updates.
 */
export class AuthService {
  private readonly client: ApiClient;

  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Registers a new driver account.
   * @param dto Registration form fields.
   */
  public register(dto: RegisterDto): Promise<MessageResponse> {
    return this.client.post<MessageResponse>("/api/v1/auth/register/", dto, {
      skipAuth: true,
    });
  }

  /**
   * Signs in with email and password and persists the returned JWT token pair.
   * @param dto Login credentials.
   */
  public async login(dto: LoginDto): Promise<LoginResponse> {
    const response = await this.client.post<LoginResponse>(
      "/api/v1/auth/login/",
      dto,
      { skipAuth: true },
    );
    await this.client.tokenStorage.setTokens({
      access: response.access,
      refresh: response.refresh,
    });
    return response;
  }

  /**
   * Clears stored authentication tokens from the configured TokenStorage.
   */
  public async logout(): Promise<void> {
    await this.client.tokenStorage.clearTokens();
  }

  /**
   * Exchanges a refresh token for a new access token.
   * @param refresh Refresh JWT string.
   */
  public refresh(refresh: string): Promise<RefreshResponse> {
    return this.client.post<RefreshResponse>(
      "/api/v1/auth/refresh/",
      { refresh },
      { skipAuth: true },
    );
  }

  /**
   * Changes the currently authenticated user's password.
   * @param dto Current and new password payload.
   */
  public changePassword(dto: ChangePasswordDto): Promise<MessageResponse> {
    return this.client.post<MessageResponse>(
      "/api/v1/auth/change-password/",
      dto,
    );
  }

  /**
   * Resets a target user's password as an administrator.
   * @param dto Target user ID and new password payload.
   */
  public adminChangePassword(
    dto: AdminChangePasswordDto,
  ): Promise<MessageResponse> {
    return this.client.post<MessageResponse>(
      "/api/v1/auth/admin/change-password/",
      dto,
    );
  }
}
