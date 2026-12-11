import {
  localStorageGetAccessToken,
  localStorageSetAccessToken,
} from "@/localstorage/localstorage";
import { getServiceAPIURL } from "@/services/service";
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
import React, { useEffect, useState } from "react";
import { IServiceContext, ServiceContext } from "./service.context";

export function ServiceProvider(props: any) {
  const [jwt, setJWT] = useState("");
  const [context, setContext] = useState<IServiceContext | undefined>();

  function fnGetJWT() {
    return BaseService.getJWT();
  }

  function fnSetJWT(jwt: string) {
    BaseService.setJWT(jwt);
    localStorageSetAccessToken(jwt);
    setJWT(jwt);
  }

  useEffect(() => {
    async function setupService() {
      //   const apiURLRequest = await fetch("/api.txt", {
      //     method: "GET",
      //   });
      //   const apiURL = await apiURLRequest.text();

      const apiURL = await getServiceAPIURL();
      BaseService.setAPIURL(apiURL);
      console.log("ServiceProvider apiURL", apiURL);

      const jwt = await localStorageGetAccessToken();
      console.log("ServiceProvider getAccessToken()", jwt);

      // if found jwt then set
      if (jwt && jwt.length > 0) {
        fnSetJWT(jwt);
      } else {
        fnSetJWT("");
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
        getJWT: fnGetJWT,
        setJWT: fnSetJWT,
      };

      setContext(newContext);
    }

    setupService();
  }, []);

  if (!context) {
    return null;
  }

  return (
    <ServiceContext.Provider value={context}>
      {props.children}
    </ServiceContext.Provider>
  );
}
