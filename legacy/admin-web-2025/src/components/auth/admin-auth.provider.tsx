import { BaseService } from "car-parking-reservation-library";
import { useState } from "react";
import { AdminAuthContext } from "../contexts/admin-context";

export function AdminAuthProvider(props: React.PropsWithChildren) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  // const [adminKey, setAdminKey] = useState("");

  async function setAdminJWT(adminJwt: string) {
    BaseService.setJWT(adminJwt);
    localStorage.setItem("adminJWT", adminJwt);
    setIsLoggedIn(true);
  }

  async function logoutAdmin() {
    // setAdminKey("");
    BaseService.setJWT("");
    localStorage.removeItem("adminJWT");
    setIsLoggedIn(false);
  }

  // async function setAdminKeyFn(key: string) {
  //   setAdminKey(key);
  //   BaseService.setAPIKey(key);
  // }

  // useEffect(() => {
  //   // try getting the api key from local storage
  //   const adminKey = localStorage.getItem("adminKey");

  //   if (adminKey && adminKey == "") {
  //     console.log("found admin key from local storage");
  //     loginFn(adminKey);
  //   }
  // }, [loginFn]);

  // useEffect(() => {
  //   // try getting the jwt from local storage and logging in
  //   const adminJWT = localStorage.getItem("adminJWT");
  //   console.log("AdminAuthProvider got adminJWT", adminJWT);

  //   if (adminJWT && adminJWT !== "") {
  //     loginFn(adminJWT);
  //   }

  //   // const listener = () => {
  //   //   const jwt = localStorage.getItem("adminJwt");
  //   //   if (!jwt || jwt === "") {
  //   //     setIsLoggedIn(false);
  //   //     BaseService.setAdminJWT("");
  //   //   }
  //   // };

  //   // window.addEventListener("storage", listener);

  //   // return () => {
  //   //   window.removeEventListener("storage", listener);
  //   // };
  // }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        setAdminJWT: setAdminJWT,
        logoutAdmin: logoutAdmin,
        isLoggedIn: isLoggedIn,
        // adminKey: adminKey,
        // setAdminKey: setAdminKeyFn,
      }}
    >
      {props.children}
    </AdminAuthContext.Provider>
  );
}
