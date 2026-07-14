import { NavLink, Outlet } from 'react-router-dom';

export default function AppShell() {
  return (
    <div className="app-shell">
      <div className="app-content">
        <Outlet />
      </div>
      <nav className="bottom-nav">
        <NavLink to="/home" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="nav-icon">🏠</span>Home
        </NavLink>
        <NavLink to="/recordings" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="nav-icon">🎬</span>Recordings
        </NavLink>
        <NavLink to="/settings" className={({ isActive }) => (isActive ? 'active' : '')}>
          <span className="nav-icon">⚙️</span>Settings
        </NavLink>
      </nav>
    </div>
  );
}
