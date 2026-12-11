import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AuthGuard } from "./components/auth/AuthGuard";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { AdminAuthProvider } from "./contexts/AdminAuthProvider";
import { NotificationProvider } from "./contexts/NotificationProvider";
import { ServiceProvider } from "./contexts/ServiceProvider";
import { CarsPage } from "./pages/CarsPage";
import { ChatPage } from "./pages/ChatPage";
import { LoginPage } from "./pages/LoginPage";
import { ParkingLotsPage } from "./pages/ParkingLotsPage";
import { PaymentsPage } from "./pages/PaymentsPage";
import { PricingSettingsPage } from "./pages/PricingSettingsPage";
import { ReservationsPage } from "./pages/ReservationsPage";
import { UsersPage } from "./pages/UsersPage";
import { appTheme } from "./theme/theme";

/**
 * Root application component composing theme, service/auth providers, and router.
 */
export function App() {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <ServiceProvider>
        <NotificationProvider>
          <AdminAuthProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route element={<AuthGuard />}>
                  <Route path="/dashboard" element={<DashboardLayout />}>
                    <Route
                      index
                      element={<Navigate to="/dashboard/parking-lots" replace />}
                    />
                    <Route path="parking-lots" element={<ParkingLotsPage />} />
                    <Route path="cars" element={<CarsPage />} />
                    <Route path="users" element={<UsersPage />} />
                    <Route path="reservations" element={<ReservationsPage />} />
                    <Route path="payments" element={<PaymentsPage />} />
                    <Route path="pricing" element={<PricingSettingsPage />} />
                    <Route path="chat" element={<ChatPage />} />
                  </Route>
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </BrowserRouter>
          </AdminAuthProvider>
        </NotificationProvider>
      </ServiceProvider>
    </ThemeProvider>
  );
}

export default App;
