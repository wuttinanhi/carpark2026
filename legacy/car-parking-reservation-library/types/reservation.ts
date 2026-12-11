import type { ICar } from "./car.js";
import type { IParkingLot } from "./parkinglot.js";
import type { IInvoice } from "./payment.js";
import type { IUserSharable } from "./user.js";

export interface IReservationRecord {
  car: ICar;
  parking_lot: IParkingLot;
  reservation: IReservation;
  user: IUserSharable;
}

export interface IReservation {
  id: number;
  car_id: number;
  parking_lot_id: number;
  user_id: number;
  start_time: string;
  end_time: string;
}

export interface CreateReservationDto {
  car_id: number;
  parking_lot_id: number;
}

export interface IEndReservationResponse {
  invoice: IInvoice;
  message: string;
}

export interface CreateReservationResponse {
  message: string;
  reservation: IReservation;
}
