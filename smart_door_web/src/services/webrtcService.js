import {
  ICE_SERVERS,
  WEBRTC_CONNECT_TIMEOUT_MS,
  WEBRTC_RECONNECT_BACKOFF_MS,
  WEBRTC_MAX_RECONNECT_ATTEMPTS,
} from '../core/constants.js';

export const ConnectionState = Object.freeze({
  IDLE: 'idle',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  FAILED: 'failed',
  CLOSED: 'closed',
});

/**
 * Owns the RTCPeerConnection lifecycle: offer/answer, ICE candidate
 * exchange, connection-state tracking, timeout, and reconnect. Used by
 * both roles — the Door Device page publishes a local stream (pass
 * `localStream`), the Live View (Home Owner) page only subscribes
 * (pass nothing, or null).
 *
 * Emits events via plain callback setters (onConnectionState, onRemoteStream,
 * onStats) rather than a full EventEmitter, to keep this dependency-free.
 */
export class WebRtcService {
  constructor({ signalingClient, localStream = null }) {
    this.signalingClient = signalingClient;
    this.localStream = localStream;

    this._pc = null;
    this.remoteStream = null;
    this._connectTimeoutId = null;
    this._reconnectTimeoutId = null;
    this._reconnectAttempts = 0;
    this._unsubscribeSignaling = null;
    this._statsIntervalId = null;

    this.onConnectionState = null; // (state) => void
    this.onRemoteStream = null; // (stream) => void
    this.onStats = null; // ({ rttMs, lossPercent, qualityLabel }) => void
  }

  _emitState(state) {
    this.onConnectionState?.(state);
  }

  async _ensurePeerConnection() {
    if (this._pc) return;

    this._pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });

    this._pc.onicecandidate = (event) => {
      if (event.candidate) this.signalingClient.sendIceCandidate(event.candidate);
    };

    this._pc.onconnectionstatechange = () => {
      const state = this._pc.connectionState;
      console.info('WebRTC connection state:', state);
      if (state === 'connected') {
        clearTimeout(this._connectTimeoutId);
        this._reconnectAttempts = 0;
        this._emitState(ConnectionState.CONNECTED);
        this._startStatsPolling();
      } else if (state === 'failed' || state === 'disconnected') {
        this._emitState(ConnectionState.RECONNECTING);
        this._scheduleReconnect();
      } else if (state === 'closed') {
        this._emitState(ConnectionState.CLOSED);
      }
    };

    this._pc.ontrack = (event) => {
      if (event.streams?.[0]) {
        this.remoteStream = event.streams[0];
        this.onRemoteStream?.(this.remoteStream);
      }
    };

    // Publisher side (Door Device): attach local camera/mic tracks.
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => this._pc.addTrack(track, this.localStream));
    }

    this._unsubscribeSignaling = this.signalingClient.onMessage((msg) => this._onSignalingMessage(msg));
  }

  /** Door Device side: create and send an SDP offer. */
  async createOffer() {
    await this._ensurePeerConnection();
    this._emitState(ConnectionState.CONNECTING);
    this._startConnectTimeout();

    const offer = await this._pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: false });
    await this._pc.setLocalDescription(offer);
    this.signalingClient.sendOffer(offer);
  }

  /** Home Owner side: react to an incoming offer with an answer. */
  async handleOffer(offer) {
    await this._ensurePeerConnection();
    this._emitState(ConnectionState.CONNECTING);
    this._startConnectTimeout();

    await this._pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await this._pc.createAnswer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
    await this._pc.setLocalDescription(answer);
    this.signalingClient.sendAnswer(answer);
  }

  async _onSignalingMessage(message) {
    switch (message.type) {
      case 'answer':
        await this._pc?.setRemoteDescription(new RTCSessionDescription(message.payload));
        break;
      case 'offer':
        await this.handleOffer(message.payload);
        break;
      case 'iceCandidate':
        try {
          await this._pc?.addIceCandidate(new RTCIceCandidate(message.payload));
        } catch (err) {
          console.warn('Failed to add ICE candidate', err);
        }
        break;
      case 'hangup':
        await this.close();
        break;
      default:
        break;
    }
  }

  _startConnectTimeout() {
    clearTimeout(this._connectTimeoutId);
    this._connectTimeoutId = setTimeout(() => {
      console.warn('WebRTC connect timed out');
      this._emitState(ConnectionState.FAILED);
      this._scheduleReconnect();
    }, WEBRTC_CONNECT_TIMEOUT_MS);
  }

  _scheduleReconnect() {
    if (this._reconnectAttempts >= WEBRTC_MAX_RECONNECT_ATTEMPTS) {
      console.error('WebRTC: max reconnect attempts reached, giving up.');
      this._emitState(ConnectionState.FAILED);
      return;
    }
    this._reconnectAttempts += 1;
    clearTimeout(this._reconnectTimeoutId);
    this._reconnectTimeoutId = setTimeout(async () => {
      console.info('WebRTC: reconnect attempt', this._reconnectAttempts);
      await this.close({ keepSignaling: true });
      if (this.localStream) {
        await this.createOffer();
      }
      // Viewer side simply waits for a fresh offer from the publisher.
    }, WEBRTC_RECONNECT_BACKOFF_MS * this._reconnectAttempts);
  }

  _startStatsPolling() {
    clearInterval(this._statsIntervalId);
    this._statsIntervalId = setInterval(async () => {
      if (!this._pc) {
        clearInterval(this._statsIntervalId);
        return;
      }
      const report = await this._pc.getStats();
      let rttMs, lossPercent;
      report.forEach((stat) => {
        if (stat.type === 'candidate-pair' && stat.currentRoundTripTime != null) {
          rttMs = stat.currentRoundTripTime * 1000;
        }
        if (stat.type === 'inbound-rtp' && stat.packetsLost != null) {
          const lost = stat.packetsLost;
          const received = stat.packetsReceived || 1;
          lossPercent = (lost / (lost + received)) * 100;
        }
      });
      let qualityLabel = 'Unknown';
      if (rttMs != null) {
        qualityLabel = rttMs < 100 ? 'Excellent' : rttMs < 250 ? 'Good' : 'Poor';
      }
      this.onStats?.({ rttMs, lossPercent, qualityLabel });
    }, 2000);
  }

  async close({ keepSignaling = false } = {}) {
    clearTimeout(this._connectTimeoutId);
    clearInterval(this._statsIntervalId);
    this._pc?.close();
    this._pc = null;
    if (!keepSignaling) {
      this._unsubscribeSignaling?.();
    }
  }

  dispose() {
    this.close();
    clearTimeout(this._reconnectTimeoutId);
  }
}
