// Centralized config. Nothing else in the app should hardcode a URL,
// timeout, or threshold — override these via a .env file (Vite reads
// VITE_* env vars) for different environments.

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5080/api';
export const SIGNALING_WS_URL = import.meta.env.VITE_SIGNALING_WS_URL || 'ws://localhost:5080/ws/signaling';

export const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  // TODO: add a TURN server for production (symmetric NAT / carrier-grade NAT).
];

export const WEBRTC_CONNECT_TIMEOUT_MS = 15000;
export const WEBRTC_RECONNECT_BACKOFF_MS = 3000;
export const WEBRTC_MAX_RECONNECT_ATTEMPTS = 5;

export const STORAGE_AUTO_DELETE_THRESHOLD_PERCENT = 0.95;
export const DEFAULT_STORAGE_LIMIT_MB = 8192;

export const AUTH_TOKEN_KEY = 'smart_door_auth_token';
export const CURRENT_USER_KEY = 'smart_door_current_user';

export const DEVICE_STATUS_POLL_INTERVAL_MS = 10000;
