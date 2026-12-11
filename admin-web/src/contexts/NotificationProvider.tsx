import Alert from "@mui/material/Alert";
import Snackbar, { type SnackbarCloseReason } from "@mui/material/Snackbar";
import {
  useCallback,
  useMemo,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import { NotificationSeverity } from "../enums/notification-severity.enum";
import { NotificationContext } from "./NotificationContext";

interface NotificationState {
  open: boolean;
  message: string;
  severity: NotificationSeverity;
}

export interface NotificationProviderProps {
  children: ReactNode;
}

/**
 * Provides global Material UI Snackbar notifications across the application.
 * @param props Provider children.
 */
export function NotificationProvider({ children }: NotificationProviderProps) {
  const [state, setState] = useState<NotificationState>({
    open: false,
    message: "",
    severity: NotificationSeverity.INFO,
  });

  const enqueue = useCallback(
    (message: string, severity: NotificationSeverity) => {
      setState({
        open: true,
        message,
        severity,
      });
    },
    [],
  );

  const showSuccess = useCallback(
    (message: string) => enqueue(message, NotificationSeverity.SUCCESS),
    [enqueue],
  );

  const showError = useCallback(
    (message: string) => enqueue(message, NotificationSeverity.ERROR),
    [enqueue],
  );

  const showInfo = useCallback(
    (message: string) => enqueue(message, NotificationSeverity.INFO),
    [enqueue],
  );

  const handleClose = useCallback(
    (
      _event: SyntheticEvent | Event | null,
      reason?: SnackbarCloseReason,
    ) => {
      if (reason === "clickaway") {
        return;
      }
      setState((prev) => ({ ...prev, open: false }));
    },
    [],
  );

  const value = useMemo(
    () => ({ showSuccess, showError, showInfo }),
    [showSuccess, showError, showInfo],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Snackbar
        open={state.open}
        autoHideDuration={5000}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleClose}
          severity={state.severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {state.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
}
