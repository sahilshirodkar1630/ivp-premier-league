import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { DataProvider, useData } from './lib/store.jsx';
import { configured } from './lib/supabase.js';
import { ThemeProvider, SetupNotice, Loading, Header } from './components/ui.jsx';
import Live from './pages/Live.jsx';
import Teams from './pages/Teams.jsx';
import Players from './pages/Players.jsx';
import Schedule from './pages/Schedule.jsx';
import Rules from './pages/Rules.jsx';
import Screen from './pages/Screen.jsx';
import { ViewersProvider } from './lib/presence.jsx';
import Profile from './pages/Profile.jsx';
import Login from './pages/Login.jsx';
import Control from './pages/admin/Control.jsx';
import ManagePlayers from './pages/admin/ManagePlayers.jsx';
import Settings from './pages/admin/Settings.jsx';

function AdminOnly({ children }) {
  const d = useData();
  const loc = useLocation();
  if (!d.authReady) return <><Header admin /><Loading /></>;
  if (!d.isAdmin) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  if (d.loading || !d.settings) return <><Header admin /><Loading error={d.error} /></>;
  return children;
}

export default function App() {
  if (!configured) return <ThemeProvider><SetupNotice /></ThemeProvider>;
  return (
    <ThemeProvider>
      <DataProvider>
        <ViewersProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Live />} />
            <Route path="/teams" element={<Teams />} />
            <Route path="/players" element={<Players />} />
            <Route path="/players/:id" element={<Profile />} />
            <Route path="/schedule" element={<Schedule />} />
            <Route path="/rules" element={<Rules />} />
            <Route path="/screen" element={<Screen />} />
            <Route path="/admin/login" element={<Login />} />
            <Route path="/admin" element={<AdminOnly><Control /></AdminOnly>} />
            <Route path="/admin/players" element={<AdminOnly><ManagePlayers /></AdminOnly>} />
            <Route path="/admin/settings" element={<AdminOnly><Settings /></AdminOnly>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </ViewersProvider>
      </DataProvider>
    </ThemeProvider>
  );
}
