import type { ApiClient } from "../client/api-client.js";
import { AuthService } from "./auth.service.js";
import { CarService } from "./car.service.js";
import { ChatService } from "./chat.service.js";
import { ParkingLotService } from "./parking-lot.service.js";
import { PaymentService } from "./payment.service.js";
import { PricingService } from "./pricing.service.js";
import { ReservationService } from "./reservation.service.js";
import { UserService } from "./user.service.js";

/**
 * Collection of all domain services bound to a shared ApiClient instance.
 */
export interface ServiceRegistry {
  apiClient: ApiClient;
  auth: AuthService;
  users: UserService;
  cars: CarService;
  parkingLots: ParkingLotService;
  pricing: PricingService;
  reservations: ReservationService;
  payments: PaymentService;
  chat: ChatService;
}

/**
 * Instantiates all domain services wired to the provided ApiClient.
 * @param apiClient Configured HTTP client instance.
 */
export function createServiceRegistry(apiClient: ApiClient): ServiceRegistry {
  return {
    apiClient,
    auth: new AuthService(apiClient),
    users: new UserService(apiClient),
    cars: new CarService(apiClient),
    parkingLots: new ParkingLotService(apiClient),
    pricing: new PricingService(apiClient),
    reservations: new ReservationService(apiClient),
    payments: new PaymentService(apiClient),
    chat: new ChatService(apiClient),
  };
}
