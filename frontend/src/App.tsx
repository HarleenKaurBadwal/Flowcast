import { Routes, Route } from "react-router-dom";
import { AppLayout } from "./components/Layout";
import { ToastProvider } from "./components/Toast";
import { UserProfileProvider } from "./components/UserProfileContext";
import { ThemeProvider } from "./components/ThemeProvider";
import { LandingPage } from "./pages/LandingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ForecastPage } from "./pages/ForecastPage";
import { ApiCostsPage } from "./pages/ApiCostsPage";
import { TransactionsPage } from "./pages/TransactionsPage";
import { AlertsPage } from "./pages/AlertsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { LinkBankPage } from "./pages/LinkBankPage";
import { ConnectSuccessPage } from "./pages/ConnectSuccessPage";
import { LoginPage } from "./pages/LoginPage";
import { SharedReportPage } from "./pages/SharedReportPage";

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <UserProfileProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/share/:token" element={<SharedReportPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/onboarding/connect" element={<LinkBankPage />} />
            <Route path="/onboarding/connect/success" element={<ConnectSuccessPage />} />
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/forecast" element={<ForecastPage />} />
              <Route path="/api-costs" element={<ApiCostsPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Routes>
        </UserProfileProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
