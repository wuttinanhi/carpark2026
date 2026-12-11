import "bootstrap/dist/css/bootstrap.min.css";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { ToastContainer } from "react-toastify";
import { AdminAuthProvider } from "./components/auth/admin-auth.provider.tsx";
import { ServiceProvider } from "./components/services/service.provider.tsx";
import { CarDashboardIndex } from "./pages/dashboard/car/index.tsx";
import { ChatDashboardIndex } from "./pages/dashboard/chat/index.tsx";
import { DashboardIndex } from "./pages/dashboard/index.tsx";
import { ParkingLotDashboardIndex } from "./pages/dashboard/parking_lot/index.tsx";
import { PaymentDashboardIndex } from "./pages/dashboard/payment/index.tsx";
import { ReservationDashboardIndex } from "./pages/dashboard/reservation/index.tsx";
import { SettingDashboardIndex } from "./pages/dashboard/setting/index.tsx";
import { UserDashboardIndex } from "./pages/dashboard/user/index.tsx";
import { Index } from "./pages/index.tsx";
import { LoginIndex } from "./pages/login/index.tsx";

createRoot(document.getElementById("root")!).render(
  // <StrictMode>
  <AdminAuthProvider>
    <ServiceProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<LoginIndex />} />
          <Route path="/dashboard" element={<DashboardIndex />} />

          <Route path="/dashboard/car" element={<CarDashboardIndex />} />

          <Route path="/dashboard/chat" element={<ChatDashboardIndex />} />

          <Route
            path="/dashboard/parking_lot"
            element={<ParkingLotDashboardIndex />}
          />

          <Route
            path="/dashboard/payment"
            element={<PaymentDashboardIndex />}
          />

          <Route
            path="/dashboard/reservation"
            element={<ReservationDashboardIndex />}
          />

          <Route
            path="/dashboard/setting"
            element={<SettingDashboardIndex />}
          />

          <Route path="/dashboard/user" element={<UserDashboardIndex />} />
        </Routes>
      </BrowserRouter>
    </ServiceProvider>
    <ToastContainer />
  </AdminAuthProvider>
  // </StrictMode>
);
