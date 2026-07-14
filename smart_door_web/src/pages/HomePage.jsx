import { useEffect, useState } from 'react';
import { apiClient } from '../services/apiClient.js';
import DeviceCard from '../components/DeviceCard.jsx';

export default function HomePage() {
  const [devices, setDevices] = useState(null);
  const [error, setError] = useState(null);

  async function load() {
    try {
      const data = await apiClient.get('/devices');
      setDevices(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <div className="app-bar">
        <span>My Doors</span>
        <span style={{ fontSize: 18, cursor: 'pointer' }}>🔔</span>
      </div>

      {error && <p className="text-danger text-center">{error}</p>}
      {!devices && !error && <p className="text-secondary text-center">Loading…</p>}
      {devices?.length === 0 && (
        <p className="text-secondary text-center" style={{ marginTop: 60 }}>No devices paired yet.</p>
      )}
      {devices?.map((device) => (
        <DeviceCard key={device.id} device={device} />
      ))}
    </div>
  );
}
