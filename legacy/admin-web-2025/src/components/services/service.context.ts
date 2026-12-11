import type {
  AuthService,
  CarService,
  ChatService,
  ParkingLotService,
  PaymentService,
  ReservationService,
  SettingService,
  UserService,
} from "car-parking-reservation-library";
import { createContext } from "react";

export interface IServiceContext {
  isReady: boolean;
  authService: AuthService;
  carService: CarService;
  chatService: ChatService;
  parkingLotService: ParkingLotService;
  paymentService: PaymentService;
  reservationService: ReservationService;
  settingService: SettingService;
  userService: UserService;
}

export const ServiceContext = createContext<IServiceContext>({} as any);
