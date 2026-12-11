import type { Car } from "./car.js";
import type { ParkingLotAvailable } from "./parking-lot.js";
import type { Invoice } from "./payment.js";
import type { UserShareable } from "./user.js";

/**
 * Parking reservation record.
 */
export interface Reservation {
  id: number;
  user_id: number;
  car_id: number | null;
  parking_lot_id: number | null;
  start_time: string;
  end_time: string | null;
}

/**
 * Expanded reservation record with linked user, car, and parking lot details.
 */
export interface ReservationRecord {
  reservation: Reservation;
  user: UserShareable | null;
  car: Car | null;
  parking_lot: ParkingLotAvailable | null;
  invoice_uuid: string | null;
}

/**
 * Payload for creating a new parking reservation.
 */
export interface CreateReservationDto {
  car_id: number;
  parking_lot_id: number;
}

/**
 * Response returned when a reservation is created.
 */
export interface CreateReservationResponse {
  message: string;
  reservation: Reservation;
}

/**
 * Response returned when an active reservation is ended and invoiced.
 */
export interface EndReservationResponse {
  message: string;
  invoice: Invoice;
}
