import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

export default function SettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [videoQuality, setVideoQuality] = useState('HD (720p)');
  const [recordingQuality, setRecordingQuality] = useState('HD (720p)');
  const [storageLimitGb, setStorageLimitGb] = useState(8);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div>
      <div className="app-bar"><span>Settings</span></div>

      <div className="section-header">Video</div>
      <div className="card">
        <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Live View Quality</label>
        <select value={videoQuality} onChange={(e) => setVideoQuality(e.target.value)}>
          <option>SD (480p)</option>
          <option>HD (720p)</option>
          <option>Full HD (1080p)</option>
        </select>
        <label style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Recording Quality</label>
        <select value={recordingQuality} onChange={(e) => setRecordingQuality(e.target.value)}>
          <option>SD (480p)</option>
          <option>HD (720p)</option>
          <option>Full HD (1080p)</option>
        </select>
      </div>

      <div className="section-header">Storage</div>
      <div className="card">
        <p style={{ margin: '0 0 8px', fontSize: 14 }}>
          Storage Limit: {storageLimitGb} GB <span className="text-secondary">(auto-delete oldest at 95% full)</span>
        </p>
        <input
          type="range"
          min="1"
          max="64"
          value={storageLimitGb}
          onChange={(e) => setStorageLimitGb(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <div className="section-header">Notifications</div>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>Motion & Doorbell Alerts</span>
        <input
          type="checkbox"
          checked={notificationsEnabled}
          onChange={(e) => setNotificationsEnabled(e.target.checked)}
          style={{ width: 'auto' }}
        />
      </div>

      <div className="section-header">Device</div>
      <div className="card">
        <p style={{ margin: '4px 0' }}>Firmware Version</p>
        <p className="text-secondary" style={{ margin: '0 0 12px', fontSize: 13 }}>web-prototype-0.1.0</p>
        <p style={{ margin: '4px 0' }}>About</p>
        <p className="text-secondary" style={{ margin: 0, fontSize: 13 }}>Smart Door — Phase 1 web prototype</p>
      </div>

      <div style={{ padding: '8px 16px 24px' }}>
        <button className="btn-outline" onClick={handleLogout}>Log Out</button>
      </div>
    </div>
  );
}
