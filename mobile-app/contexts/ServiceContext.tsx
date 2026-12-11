import type { LoginDto, ServiceRegistry, UserFull } from "@carpark/shared";
import { createContext, useContext } from "react";
import type { SnackbarVariant } from "@/enums/snackbar-variant.enum";

export interface ServiceContextValue {
  services: ServiceRegistry;
  user: UserFull | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  apiUrl: string;
  setApiUrl: (url: string) => Promise<void>;
  resetApiUrl: () => Promise<void>;
  signIn: (dto: LoginDto) => Promise<UserFull>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<UserFull | null>;
  showSnackbar: (message: string, variant?: SnackbarVariant) => void;
}

export const ServiceContext = createContext<ServiceContextValue | null>(null);

/**
 * Returns the shared mobile service registry, auth session, API URL controls, and snackbar helper.
 */
export function useServices(): ServiceContextValue {
  const context = useContext(ServiceContext);
  if (!context) {
    throw new Error("useServices must be used within a ServiceProvider.");
  }
  return context;
}
