import type { UserRole } from "../enums/user-role.enum.js";

/**
 * Publicly shareable user fields safe for display to other drivers or in chat.
 */
export interface UserShareable {
  id: number;
  email: string;
  username: string;
  firstname: string;
  lastname: string;
  phone_number: string;
  role: UserRole;
}

/**
 * Full user profile including sensitive citizen identification.
 */
export interface UserFull extends UserShareable {
  citizen_id: string;
}

/**
 * Payload for updating user profile fields.
 */
export interface UpdateUserDto {
  firstname: string;
  lastname: string;
  phone_number: string;
  citizen_id: string;
}
