import { v4 as uuidLike } from '../core/uuid.js';
import { saveRecording, getAllRecordings, deleteRecording, getTotalStorageUsedMb } from './recordingDb.js';
import { STORAGE_AUTO_DELETE_THRESHOLD_PERCENT, DEFAULT_STORAGE_LIMIT_MB } from '../core/constants.js';

/**
 * High-level start/stop recording control flow, using the browser's
 * MediaRecorder API against a live MediaStream. Mirrors the Flutter
 * version's RecordingManager + RecordingStorageService responsibilities,
 * combined into one module since the browser doesn't distinguish
 * "file placement" from "encoding" the way native platform code does.
 */
export class RecordingManager {
  constructor() {
    this._mediaRecorder = null;
    this._chunks = [];
    this._startedAt = null;
    this._deviceId = null;
    this._trigger = 'Manual';
  }

  get isRecording() {
    return this._mediaRecorder?.state === 'recording';
  }

  start(stream, { deviceId, trigger = 'Manual' } = {}) {
    if (this.isRecording) throw new Error('A recording is already in progress.');
    if (!stream) throw new Error('No active stream to record.');

    this._chunks = [];
    this._deviceId = deviceId;
    this._trigger = trigger;
    this._startedAt = new Date();

    this._mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
    this._mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) this._chunks.push(event.data);
    };
    this._mediaRecorder.start();
  }

  /** Resolves once the recorder has flushed its final chunk and the recording is saved. */
  stop() {
    return new Promise((resolve, reject) => {
      if (!this.isRecording) {
        reject(new Error('No active recording to stop.'));
        return;
      }
      this._mediaRecorder.onstop = async () => {
        try {
          const blob = new Blob(this._chunks, { type: 'video/webm' });
          const durationSeconds = Math.round((Date.now() - this._startedAt.getTime()) / 1000);
          const record = {
            id: uuidLike(),
            deviceId: this._deviceId,
            startedAt: this._startedAt.toISOString(),
            durationSeconds,
            fileSizeBytes: blob.size,
            trigger: this._trigger,
            blob,
          };
          await saveRecording(record);
          await this._enforceStorageLimit();
          resolve(record);
        } catch (err) {
          reject(err);
        }
      };
      this._mediaRecorder.stop();
    });
  }

  async _enforceStorageLimit(storageLimitMb = DEFAULT_STORAGE_LIMIT_MB) {
    const used = await getTotalStorageUsedMb();
    if (used / storageLimitMb < STORAGE_AUTO_DELETE_THRESHOLD_PERCENT) return;

    const all = await getAllRecordings();
    const sorted = [...all].sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt));
    let runningUsed = used;
    for (const rec of sorted) {
      if (runningUsed / storageLimitMb < STORAGE_AUTO_DELETE_THRESHOLD_PERCENT * 0.9) break;
      await deleteRecording(rec.id);
      runningUsed -= rec.fileSizeBytes / (1024 * 1024);
      console.info(`Auto-deleted recording ${rec.id} to free storage.`);
    }
  }
}
