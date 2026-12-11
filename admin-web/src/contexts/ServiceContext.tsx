import type { ServiceRegistry } from "@carpark/shared";
import { createContext, useContext } from "react";

export interface ServiceContextValue {
  services: ServiceRegistry;
  apiUrl: string;
  setApiUrl: (url: string) => void;
  resetApiUrl: () => void;
  registerUnauthorizedHandler: (handler: () => void) => () => void;
}

export const ServiceContext = createContext<ServiceContextValue | null>(null);

/**
 * Returns the shared @carpark/shared service registry and API URL controls.
 */
export function useServices(): ServiceContextValue {
  const context = useContext(ServiceContext);
  if (!context) {
    throw new Error("useServices must be used within a ServiceProvider.");
  }
  return context;
}
