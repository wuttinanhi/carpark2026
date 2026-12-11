import LocalParkingIcon from "@mui/icons-material/LocalParking";
import SettingsIcon from "@mui/icons-material/Settings";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Collapse from "@mui/material/Collapse";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { extractApiErrorMessage } from "@carpark/shared";
import { useAdminAuth } from "../contexts/AdminAuthContext";
import { useNotification } from "../contexts/NotificationContext";
import { useServices } from "../contexts/ServiceContext";

interface LocationState {
  from?: {
    pathname?: string;
  };
}

/**
 * Administrator login page with optional API base URL configuration override.
 */
export function LoginPage() {
  const { isAuthenticated, isLoading, login } = useAdminAuth();
  const { apiUrl, setApiUrl, resetApiUrl } = useServices();
  const { showSuccess, showInfo } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [apiUrlInput, setApiUrlInput] = useState(apiUrl);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: "background.default",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function resolveRedirectTarget(): string {
    const state = location.state as LocationState | null;
    const target = state?.from?.pathname;
    if (target && target.startsWith("/dashboard")) {
      return target;
    }
    return "/dashboard";
  }

  function handleResetApiUrl() {
    resetApiUrl();
    setApiUrlInput(apiUrl);
    showInfo("API URL reset to runtime default.");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Email and password are required.");
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      if (showApiConfig && apiUrlInput.trim() && apiUrlInput.trim() !== apiUrl) {
        setApiUrl(apiUrlInput);
      }
      await login({ email: trimmedEmail, password });
      showSuccess("Signed in to CarPark Admin.");
      navigate(resolveRedirectTarget(), { replace: true });
    } catch (error) {
      setErrorMessage(
        extractApiErrorMessage(error, "Unable to sign in. Check your credentials."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        p: 2,
      }}
    >
      <Card sx={{ width: "100%", maxWidth: 420 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <LocalParkingIcon color="primary" sx={{ fontSize: 36 }} />
              <Box>
                <Typography variant="h5" color="primary.main">
                  CarPark Admin
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sign in with an administrator account
                </Typography>
              </Box>
            </Stack>

            {errorMessage && <Alert severity="error">{errorMessage}</Alert>}

            <form onSubmit={(event) => void handleSubmit(event)} noValidate>
              <Stack spacing={2.5}>
                <TextField
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  autoFocus
                  required
                  fullWidth
                  disabled={submitting}
                />
                <TextField
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                  fullWidth
                  disabled={submitting}
                />

                <Box>
                  <Button
                    type="button"
                    size="small"
                    color="inherit"
                    startIcon={<SettingsIcon />}
                    onClick={() => {
                      setApiUrlInput(apiUrl);
                      setShowApiConfig((prev) => !prev);
                    }}
                  >
                    {showApiConfig ? "Hide API Settings" : "API Settings"}
                  </Button>
                  <Collapse in={showApiConfig}>
                    <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                      <TextField
                        label="API Base URL"
                        size="small"
                        value={apiUrlInput}
                        onChange={(event) => setApiUrlInput(event.target.value)}
                        placeholder="http://localhost:8080"
                        fullWidth
                        disabled={submitting}
                      />
                      <Stack direction="row" spacing={1}>
                        <Button
                          type="button"
                          size="small"
                          variant="outlined"
                          onClick={() => {
                            setApiUrl(apiUrlInput);
                            showInfo("API URL updated.");
                          }}
                          disabled={submitting || !apiUrlInput.trim()}
                        >
                          Apply URL
                        </Button>
                        <Button
                          type="button"
                          size="small"
                          color="inherit"
                          onClick={handleResetApiUrl}
                          disabled={submitting}
                        >
                          Reset Default
                        </Button>
                      </Stack>
                    </Stack>
                  </Collapse>
                </Box>

                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  fullWidth
                  disabled={submitting}
                  startIcon={
                    submitting ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : null
                  }
                >
                  {submitting ? "Signing In..." : "Sign In"}
                </Button>
              </Stack>
            </form>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
