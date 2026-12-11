import type { UserShareable } from "./user.js";

/**
 * Registered vehicle owned by a user.
 */
export interface Car {
  id: number;
  owner_id: number;
  license_plate: string;
  car_type: string;
  owner: UserShareable | null;
}

/**
 * Payload for a user registering a new car.
 */
export interface CreateCarDto {
  license_plate: string;
  car_type: string;
}

/**
 * Payload for a user updating one of their cars.
 */
export interface UpdateCarDto {
  license_plate: string;
  car_type: string;
}

/**
 * Payload for an administrator creating a car assigned to a specific owner.
 */
export interface AdminCreateCarDto extends CreateCarDto {
  owner_id: number;
}

/**
 * Payload for an administrator updating a car and its owner assignment.
 */
export interface AdminUpdateCarDto extends UpdateCarDto {
  owner_id: number;
}
