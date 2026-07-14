/**
 * Abstraction over "whatever is producing the door's video/audio feed".
 *
 * Today the implementation is `BrowserCameraService` — a phone or laptop's
 * camera/mic via getUserMedia, opened in a regular browser tab. Later this
 * becomes a Raspberry Pi 5 + Camera Module streaming source (e.g. via an
 * RTSP-to-WebRTC bridge or a small native publisher process). Nothing
 * outside this module — WebRTC signaling, the recording manager, the UI —
 * should know or care which concrete source is in use. Swapping the camera
 * source means writing one new class with the same method names and
 * swapping the import in `serviceLocator.js`; no other file changes.
 */
export class CameraService {
  async start(/* { facingMode, width, height } */) {
    throw new Error('Not implemented');
  }
  stop() {
    throw new Error('Not implemented');
  }
  setMicEnabled(_enabled) {
    throw new Error('Not implemented');
  }
  getStream() {
    throw new Error('Not implemented');
  }
}

export class CameraServiceError extends Error {}

/** Current implementation: browser getUserMedia (phone or laptop camera). */
export class BrowserCameraService extends CameraService {
  constructor() {
    super();
    this._stream = null;
  }

  get isInitialized() {
    return this._stream !== null;
  }

  getStream() {
    return this._stream;
  }

  async start({ facingMode = 'environment', width = 1280, height = 720 } = {}) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new CameraServiceError('getUserMedia is not supported in this browser.');
    }
    try {
      this._stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: { facingMode, width: { ideal: width }, height: { ideal: height } },
      });
      return this._stream;
    } catch (err) {
      throw new CameraServiceError(`Failed to acquire camera/mic: ${err.message}`);
    }
  }

  stop() {
    this._stream?.getTracks().forEach((track) => track.stop());
    this._stream = null;
  }

  setMicEnabled(enabled) {
    this._stream?.getAudioTracks().forEach((track) => {
      track.enabled = enabled;
    });
  }

  setVideoEnabled(enabled) {
    this._stream?.getVideoTracks().forEach((track) => {
      track.enabled = enabled;
    });
  }
}
