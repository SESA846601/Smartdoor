import { Link } from 'react-router-dom';

const STATUS_COLOR = {
  Online: 'var(--online)',
  Offline: 'var(--offline)',
  Connecting: 'var(--warning)',
};

export default function DeviceCard({ device }) {
  const storagePercent = device.storageLimitMb
    ? Math.round((device.storageUsedMb / device.storageLimitMb) * 100)
    : 0;
  const isOnline = device.status === 'Online';

  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
        <span className="status-dot" style={{ background: STATUS_COLOR[device.status] || 'var(--offline)' }} />
        <span style={{ flex: 1, fontWeight: 600 }}>{device.name}</span>
        <span style={{ fontSize: 13, color: STATUS_COLOR[device.status] }}>{device.status}</span>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <div className="metric-chip">🔋 {device.batteryPercent}%</div>
        <div className="metric-chip">💾 {storagePercent}% used</div>
        <div className="metric-chip">{device.cameraActive ? '📹 Camera on' : '📷 Camera off'}</div>
      </div>

      {isOnline ? (
        <Link to={`/live/${device.id}`} className="btn-primary" style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}>
          ▶ Quick Live View
        </Link>
      ) : (
        <button className="btn-primary" disabled>▶ Quick Live View</button>
      )}
    </div>
  );
}
