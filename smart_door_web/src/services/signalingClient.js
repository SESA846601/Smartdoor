/**
 * Thin WebSocket client for the backend's signaling relay
 * (SmartDoorApi: ws://<host>/ws/signaling?roomId=<deviceId>). Handles
 * (de)serialization only — connection-state semantics live in webrtcService.js.
 */
import { SIGNALING_WS_URL } from '../core/constants.js';

export class SignalingClient {
  constructor(roomId) {
    this.roomId = roomId;
    this._socket = null;
    this._listeners = new Set();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const url = `${SIGNALING_WS_URL}?roomId=${encodeURIComponent(this.roomId)}`;
      this._socket = new WebSocket(url);

      this._socket.onopen = () => resolve();
      this._socket.onerror = (err) => reject(err);
      this._socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          this._listeners.forEach((listener) => listener(message));
        } catch {
          console.warn('Failed to parse signaling message', event.data);
        }
      };
      this._socket.onclose = () => {
        console.info('Signaling socket closed');
      };
    });
  }

  onMessage(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _send(type, payload) {
    if (this._socket?.readyState !== WebSocket.OPEN) return;
    this._socket.send(JSON.stringify({ type, payload, roomId: this.roomId }));
  }

  sendOffer(offer) {
    this._send('offer', { sdp: offer.sdp, type: offer.type });
  }

  sendAnswer(answer) {
    this._send('answer', { sdp: answer.sdp, type: answer.type });
  }

  sendIceCandidate(candidate) {
    this._send('iceCandidate', {
      candidate: candidate.candidate,
      sdpMid: candidate.sdpMid,
      sdpMLineIndex: candidate.sdpMLineIndex,
    });
  }

  sendHangup() {
    this._send('hangup', {});
  }

  disconnect() {
    this._socket?.close();
    this._socket = null;
    this._listeners.clear();
  }
}
