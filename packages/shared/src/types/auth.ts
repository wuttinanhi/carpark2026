import type { UserFull } from "./user.js";

/**
 * Payload for registering a new user account.
 */
export interface RegisterDto {
  email: string;
  password: string;
  username: string;
  firstname: string;
  lastname: string;
  phone_number: string;
  citizen_id: string;
}

/**
 * Credentials required to authenticate a user.
 */
export interface LoginDto {
  email: string;
  password: string;
}

/**
 * Response returned after a successful login.
 */
export interface LoginResponse {
  access: string;
  refresh: string;
  user: UserFull;
}

/**
 * Response returned when refreshing an access token.
 */
export interface RefreshResponse {
  access: string;
}

/**
 * Payload for a signed-in user changing their own password.
 */
export interface ChangePasswordDto {
  password: string;
  new_password: string;
}

/**
 * Payload for an administrator resetting a user's password.
 */
export interface AdminChangePasswordDto {
  user_id: number;
  new_password: string;
  password?: string;
}
