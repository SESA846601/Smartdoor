export default function RecordingTile({ recording, onPlay, onDelete }) {
  const started = new Date(recording.startedAt);
  const dateLabel = started.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const timeLabel = started.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const sizeMb = ((recording.fileSizeBytes || 0) / (1024 * 1024)).toFixed(1);

  return (
    <div className="recording-tile">
      <div className="recording-thumb" onClick={onPlay} style={{ cursor: 'pointer' }}>▶️</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div>{dateLabel} • {timeLabel}</div>
        <div className="text-secondary" style={{ fontSize: 12, margin: '4px 0' }}>
          {recording.durationSeconds}s • {sizeMb} MB
        </div>
        <span className="badge">{recording.trigger}</span>
      </div>
      <button className="icon-btn" style={{ color: 'var(--danger)' }} onClick={onDelete}>🗑</button>
    </div>
  );
}
