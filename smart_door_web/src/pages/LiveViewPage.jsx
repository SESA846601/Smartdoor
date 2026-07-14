import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { SignalingClient } from '../services/signalingClient.js';
import { WebRtcService, ConnectionState } from '../services/webrtcService.js';
import { RecordingManager } from '../services/recordingManager.js';

const STATE_LABEL = {
  [ConnectionState.CONNECTING]: 'Connecting to door…',
  [ConnectionState.RECONNECTING]: 'Reconnecting…',
  [ConnectionState.FAILED]: 'Connection failed',
  [ConnectionState.IDLE]: 'Waiting for stream…',
};

const QUALITY_COLOR = { Excellent: 'var(--online)', Good: 'var(--warning)', Poor: 'var(--danger)' };

export default function LiveViewPage() {
  const { deviceId } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const serviceRef = useRef(null);
  const recorderRef = useRef(new RecordingManager());

  const [connectionState, setConnectionState] = useState(ConnectionState.CONNECTING);
  const [stats, setStats] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    let disposed = false;

    async function connect() {
      const signaling = new SignalingClient(deviceId);
      await signaling.connect();

      const service = new WebRtcService({ signalingClient: signaling });
      service.onConnectionState = (state) => !disposed && setConnectionState(state);
      service.onRemoteStream = (stream) => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      };
      service.onStats = (s) => !disposed && setStats(s);
      serviceRef.current = service;
      // Viewer role: just wait for the Door Device's offer (arrives via
      // the signaling subscription set up inside WebRtcService).
    }

    connect();
    return () => {
      disposed = true;
      serviceRef.current?.dispose();
    };
  }, [deviceId]);

  function toggleMic() {
    setMicOn((v) => !v);
    videoRef.current?.srcObject?.getAudioTracks().forEach((t) => (t.enabled = !micOn));
  }

  function toggleSpeaker() {
    setSpeakerOn((v) => !v);
    if (videoRef.current) videoRef.current.muted = speakerOn; // was on -> now mute
  }

  async function toggleRecording() {
    const stream = videoRef.current?.srcObject;
    if (!isRecording) {
      if (!stream) return;
      recorderRef.current.start(stream, { deviceId, trigger: 'Manual' });
      setIsRecording(true);
    } else {
      await recorderRef.current.stop();
      setIsRecording(false);
    }
  }

  function takeScreenshot() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const link = document.createElement('a');
    link.download = `smart-door-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  const isConnected = connectionState === ConnectionState.CONNECTED;

  return (
    <div className="live-view-root">
      <video ref={videoRef} className="live-view-video" autoPlay playsInline muted={!speakerOn} />

      {!isConnected && (
        <div className="overlay-center">
          {connectionState === ConnectionState.FAILED ? (
            <span style={{ fontSize: 32 }}>⚠️</span>
          ) : (
            <div className="spinner" />
          )}
          <span>{STATE_LABEL[connectionState] || 'Waiting for stream…'}</span>
        </div>
      )}

      <div className="live-view-topbar">
        <button className="icon-btn glass" onClick={() => navigate(-1)}>←</button>
        {stats && (
          <span className="glass" style={{ padding: '8px 12px', fontSize: 12 }}>
            <span style={{ color: QUALITY_COLOR[stats.qualityLabel] || 'white' }}>●</span>{' '}
            {stats.qualityLabel} • {stats.rttMs ? Math.round(stats.rttMs) : '--'}ms
          </span>
        )}
      </div>

      <div className="live-view-controls glass">
        <button className="icon-btn" onClick={toggleMic}>{micOn ? '🎤' : '🔇'}</button>
        <button className="icon-btn" onClick={toggleSpeaker}>{speakerOn ? '🔊' : '🔈'}</button>
        <button className="icon-btn" onClick={takeScreenshot}>📸</button>
        <button className="icon-btn" style={{ color: isRecording ? 'var(--recording)' : 'white' }} onClick={toggleRecording}>
          {isRecording ? '⏹' : '⏺'}
        </button>
      </div>
    </div>
  );
}
