import type { LoginDto, UserFull } from "@carpark/shared";
import { createContext, useContext } from "react";

export interface AdminAuthContextValue {
  user: UserFull | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (dto: LoginDto) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<UserFull | null>;
}

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(
  null,
);

/**
 * Returns authenticated admin state and session management actions.
 */
export function useAdminAuth(): AdminAuthContextValue {
  const context = useContext(AdminAuthContext);
  if (!context) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider.");
  }
  return context;
}
