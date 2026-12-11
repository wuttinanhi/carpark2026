import {
  AuthService,
  BaseService,
  CarService,
  ChatService,
  FetcherWrapper,
  ParkingLotService,
  PaymentService,
  ReservationService,
  SettingService,
  UserService,
} from "car-parking-reservation-library";
import { useContext, useEffect, useState } from "react";
import { AdminAuthContext } from "../contexts/admin-context";
import { ServiceContext, type IServiceContext } from "./service.context";

export function ServiceProvider(props: any) {
  const adminAuthContext = useContext(AdminAuthContext);

  // const [isReady, setIsReady] = useState(false);
  const [context, setContext] = useState<IServiceContext | undefined>();

  useEffect(() => {
    async function setupService() {
      // if (!adminAuthContext || !adminAuthContext.isLoggedIn) {
      //   console.log(
      //     "ServiceProvider adminAuthContext is not ready",
      //     adminAuthContext,
      //     adminAuthContext.isLoggedIn
      //   );
      //   return;
      // }

      if (!adminAuthContext) {
        console.log("adminAuthContext is not ready");
        return;
      }

      const checkAPIURL = BaseService.getAPIURL();
      if (!checkAPIURL || checkAPIURL.length <= 0) {
        const apiURLRequest = await fetch("/api.txt", {
          method: "GET",
        });
        const apiURL = await apiURLRequest.text();
        BaseService.setAPIURL(apiURL);
        console.log("apiURL", apiURL);
      }

      const adminJWT = localStorage.getItem("adminJWT");
      console.log("localStorage.getItem adminJWT", adminJWT);

      // if found then setAdminKey
      if (adminJWT && adminJWT.length > 0) {
        await adminAuthContext.setAdminJWT(adminJWT);
      } else {
        await adminAuthContext.logoutAdmin();
      }

      const fetcher = new FetcherWrapper(
        BaseService.getAPIURL(),
        BaseService.getJWT()
      );

      const authService = new AuthService(fetcher);
      const carService = new CarService(fetcher);
      const chatService = new ChatService(fetcher);
      const parkingLot = new ParkingLotService(fetcher);
      const paymentService = new PaymentService(fetcher);
      const reservationService = new ReservationService(fetcher);
      const settingService = new SettingService(fetcher);
      const userService = new UserService(fetcher);

      const newContext: IServiceContext = {
        isReady: true,
        authService,
        carService,
        chatService,
        parkingLotService: parkingLot,
        paymentService,
        reservationService,
        settingService,
        userService,
      };

      setContext(newContext);
    }

    setupService();
  }, [adminAuthContext]);

  if (!adminAuthContext) {
    return "AdminAuthContext is not unavailable in ServiceProvider";
  }

  if (!context) {
    return "ServiceProvider context is undefined";
  }

  return (
    <ServiceContext.Provider value={context}>
      {props.children}
    </ServiceContext.Provider>
  );
}
