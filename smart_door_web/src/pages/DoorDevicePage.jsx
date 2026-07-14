import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BrowserCameraService } from '../services/cameraService.js';
import { SignalingClient } from '../services/signalingClient.js';
import { WebRtcService, ConnectionState } from '../services/webrtcService.js';

/**
 * Runs on the device acting as the physical door unit (today: a phone's
 * browser tab pointed at this page). Starts the rear camera + mic via
 * CameraService, publishes the stream over WebRTC, and shows a minimal
 * kiosk status UI. Visit /door/<deviceId> directly on the camera phone
 * — this is intentionally outside the Home Owner's bottom-nav shell.
 */
export default function DoorDevicePage() {
  const { deviceId = 'door-01' } = useParams();
  const videoRef = useRef(null);
  const [statusText, setStatusText] = useState('Starting camera…');

  useEffect(() => {
    let disposed = false;
    const camera = new BrowserCameraService();
    let service;

    async function start() {
      try {
        const stream = await camera.start({ facingMode: 'environment' });
        if (disposed) return;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setStatusText('Camera live — publishing to signaling server…');

        const signaling = new SignalingClient(deviceId);
        await signaling.connect();

        service = new WebRtcService({ signalingClient: signaling, localStream: stream });
        service.onConnectionState = (state) => {
          if (disposed) return;
          setStatusText(
            {
              [ConnectionState.CONNECTED]: 'Streaming — a viewer is connected',
              [ConnectionState.CONNECTING]: 'Waiting for a viewer to connect…',
              [ConnectionState.RECONNECTING]: 'Connection interrupted — reconnecting…',
              [ConnectionState.FAILED]: 'Connection failed',
            }[state] || 'Idle'
          );
        };
        await service.createOffer();
      } catch (err) {
        if (!disposed) setStatusText(`Error: ${err.message}`);
      }
    }

    start();
    return () => {
      disposed = true;
      service?.dispose();
      camera.stop();
    };
  }, [deviceId]);

  return (
    <div className="live-view-root">
      <video ref={videoRef} className="live-view-video" autoPlay playsInline muted />
      <div className="live-view-topbar" style={{ justifyContent: 'flex-start' }}>
        <div className="glass" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>🚪</span>
          <span style={{ fontSize: 13 }}>{statusText}</span>
        </div>
      </div>
    </div>
  );
}
