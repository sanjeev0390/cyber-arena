import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ToastProvider } from "../components/common/Toast.jsx";
import { GameLayout } from "../components/layout/GameLayout.jsx";
import { LandingPage } from "../pages/LandingPage.jsx";
import { LoginPage, RegisterPage } from "../pages/AuthPages.jsx";
import { DashboardPage } from "../pages/DashboardPage.jsx";
import { LobbyPage } from "../pages/LobbyPage.jsx";
import { CharactersPage, WeaponsPage } from "../pages/LoadoutPages.jsx";
import { LeaderboardPage } from "../pages/LeaderboardPage.jsx";
import { ProfilePage } from "../pages/ProfilePage.jsx";
import { SettingsPage } from "../pages/SettingsPage.jsx";
import { GamePage } from "../pages/GamePage.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/game" element={<GamePage />} />
          <Route element={<GameLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/lobby" element={<LobbyPage />} />
            <Route path="/characters" element={<CharactersPage />} />
            <Route path="/weapons" element={<WeaponsPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
