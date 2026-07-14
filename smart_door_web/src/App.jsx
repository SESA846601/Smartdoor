import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import AppShell from './components/AppShell.jsx';
import LoginPage from './pages/LoginPage.jsx';
import HomePage from './pages/HomePage.jsx';
import RecordingsPage from './pages/RecordingsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import LiveViewPage from './pages/LiveViewPage.jsx';
import DoorDevicePage from './pages/DoorDevicePage.jsx';

/** Redirects to /login if there's no cached user (mirrors the Flutter app's GoRouter guard). */
function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Door Device role: opened directly on the camera phone's browser,
              deliberately outside the Home Owner's shell/auth guard. */}
          <Route path="/door/:deviceId" element={<DoorDevicePage />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/live/:deviceId" element={<RequireAuth><LiveViewPage /></RequireAuth>} />

          <Route element={<RequireAuth><AppShell /></RequireAuth>}>
            <Route path="/home" element={<HomePage />} />
            <Route path="/recordings" element={<RecordingsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
