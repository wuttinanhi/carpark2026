import { ApiClient, createServiceRegistry } from "@carpark/shared";
import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getDefaultApiUrl,
  getInitialApiUrl,
  normalizeApiUrl,
  persistApiUrlOverride,
} from "../config/runtime-config";
import { BrowserTokenStorage } from "../services/browser-token-storage";
import { ServiceContext } from "./ServiceContext";

export interface ServiceProviderProps {
  children: ReactNode;
}

/**
 * Initializes ApiClient with localStorage token storage and exposes domain services.
 * @param props Provider children.
 */
export function ServiceProvider({ children }: ServiceProviderProps) {
  const [apiUrl, setApiUrlState] = useState<string>(() => getInitialApiUrl());
  const [unauthorizedHandlers] = useState<Set<() => void>>(() => new Set());

  const services = useMemo(() => {
    const tokenStorage = new BrowserTokenStorage();
    const apiClient = new ApiClient({
      baseUrl: apiUrl,
      tokenStorage,
      onUnauthorized: () => {
        unauthorizedHandlers.forEach((handler) => handler());
      },
    });
    return createServiceRegistry(apiClient);
  }, [apiUrl, unauthorizedHandlers]);

  const setApiUrl = useCallback((nextUrl: string) => {
    const normalized = normalizeApiUrl(nextUrl);
    if (!normalized) {
      return;
    }
    persistApiUrlOverride(normalized);
    setApiUrlState(normalized);
  }, []);

  const resetApiUrl = useCallback(() => {
    const defaultUrl = getDefaultApiUrl();
    persistApiUrlOverride(null);
    setApiUrlState(defaultUrl);
  }, []);

  const registerUnauthorizedHandler = useCallback(
    (handler: () => void) => {
      unauthorizedHandlers.add(handler);
      return () => {
        unauthorizedHandlers.delete(handler);
      };
    },
    [unauthorizedHandlers],
  );

  const value = useMemo(
    () => ({
      services,
      apiUrl,
      setApiUrl,
      resetApiUrl,
      registerUnauthorizedHandler,
    }),
    [services, apiUrl, setApiUrl, resetApiUrl, registerUnauthorizedHandler],
  );

  return (
    <ServiceContext.Provider value={value}>{children}</ServiceContext.Provider>
  );
}
