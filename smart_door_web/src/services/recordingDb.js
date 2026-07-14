/**
 * IndexedDB-backed local storage for recordings (metadata + video blob
 * together). This is the browser equivalent of the Flutter version's
 * SQLite-metadata + Recordings/Year/Month/Day/ file tree — a browser tab
 * can't write arbitrary folders to disk, so IndexedDB is the closest
 * "local device storage only" analog. Swapping this for OPFS
 * (Origin Private File System) later would let a PWA use real files
 * without changing the calling code below `recordingManager.js`.
 */
const DB_NAME = 'smart_door_db';
const STORE_NAME = 'recordings';
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveRecording(record) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllRecordings() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const rows = req.result.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteRecording(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getTotalStorageUsedMb() {
  const rows = await getAllRecordings();
  const totalBytes = rows.reduce((sum, r) => sum + (r.fileSizeBytes || 0), 0);
  return totalBytes / (1024 * 1024);
}
