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
import React from "react";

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
  setJWT: (jwt: string) => void;
  getJWT: () => string;
}

export const ServiceContext = React.createContext<IServiceContext>({} as any);
