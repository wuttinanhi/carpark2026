import { createContext } from "react";

export interface IAuthContext {
  isLoggedIn: boolean;
  setAdminJWT: (adminJwt: string) => Promise<void>;
  logoutAdmin: () => Promise<void>;
  // setAdminKey: (key: string) => Promise<void>;
  // adminKey: string;
}

export const AdminAuthContext = createContext<IAuthContext>({} as IAuthContext);
