import { useEffect, useState } from 'react';
import { getAllRecordings, deleteRecording } from '../services/recordingDb.js';
import RecordingTile from '../components/RecordingTile.jsx';

export default function RecordingsPage() {
  const [recordings, setRecordings] = useState(null);
  const [query, setQuery] = useState('');
  const [playingUrl, setPlayingUrl] = useState(null);

  async function load() {
    const all = await getAllRecordings();
    setRecordings(all);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = recordings?.filter((r) =>
    query ? r.trigger.toLowerCase().includes(query.toLowerCase()) : true
  );

  async function handleDelete(id) {
    await deleteRecording(id);
    load();
  }

  function handlePlay(recording) {
    const url = URL.createObjectURL(recording.blob);
    setPlayingUrl(url);
  }

  return (
    <div>
      <div className="app-bar"><span>Recordings</span></div>
      <div style={{ padding: '0 16px' }}>
        <input
          placeholder="Search recordings…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {playingUrl && (
        <div style={{ padding: '0 16px 16px' }}>
          <video src={playingUrl} controls style={{ width: '100%', borderRadius: 16 }} />
        </div>
      )}

      {!recordings && <p className="text-secondary text-center">Loading…</p>}
      {filtered?.length === 0 && (
        <p className="text-secondary text-center" style={{ marginTop: 40 }}>No recordings yet.</p>
      )}
      {filtered?.map((rec) => (
        <RecordingTile
          key={rec.id}
          recording={rec}
          onPlay={() => handlePlay(rec)}
          onDelete={() => handleDelete(rec.id)}
        />
      ))}
    </div>
  );
}
