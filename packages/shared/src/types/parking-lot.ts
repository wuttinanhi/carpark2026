import type { Car } from "./car.js";
import type { Reservation } from "./reservation.js";
import type { UserShareable } from "./user.js";

/**
 * Summary parking lot view showing availability status.
 */
export interface ParkingLotAvailable {
  id: number;
  location: string;
  open_status: boolean;
  available: boolean;
}

/**
 * Administrative parking lot view including current occupancy details.
 */
export interface ParkingLotDetail extends ParkingLotAvailable {
  reservation: Reservation | null;
  car: Car | null;
  user: UserShareable | null;
}

/**
 * Payload for creating a parking lot.
 */
export interface CreateParkingLotDto {
  location: string;
  open_status: boolean;
}

/**
 * Payload for updating a parking lot.
 */
export interface UpdateParkingLotDto {
  location: string;
  open_status: boolean;
}
