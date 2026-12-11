import { createContext, useContext } from "react";

export interface NotificationContextValue {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showInfo: (message: string) => void;
}

export const NotificationContext =
  createContext<NotificationContextValue | null>(null);

/**
 * Returns global notification helpers for success, error, and info toasts.
 */
export function useNotification(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotification must be used within a NotificationProvider.",
    );
  }
  return context;
}
