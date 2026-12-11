import type { IReservation } from "../types/reservation.js";
import type { ICar } from "./car.js";
import type { IUserSharable } from "./user.js";

export interface IParkingLot {
  available: boolean;
  car: ICar | null;
  id: number;
  location: string;
  open_status: boolean;
  reservation: IReservation | null;
  user: IUserSharable | null;
}

export interface IParkingLotAvailable {
  available: boolean;
  id: number;
  location: string;
  open_status: boolean;
}

export interface AdminParkingLotAddDTO {
  location: string;
  open_status: boolean;
}

export interface AdminParkingLotUpdateDTO extends AdminParkingLotAddDTO {
  id: number;
}

export interface AdminParkingLotDeleteDTO {
  id: number;
}
