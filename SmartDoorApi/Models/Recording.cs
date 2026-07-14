namespace SmartDoorApi.Models;

public enum RecordingTrigger { Manual, Motion, DoorbellPress, Scheduled }

/// <summary>
/// Metadata only. The actual video bytes stay on the Home Owner's device
/// (local storage only, per the product requirement) — the backend never
/// stores or proxies video, only the recording's metadata for cross-device
/// listing/search in the future.
/// </summary>
public class Recording
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string DeviceId { get; set; } = string.Empty;
    public DateTime StartedAt { get; set; }
    public int DurationSeconds { get; set; }
    public long FileSizeBytes { get; set; }
    public RecordingTrigger Trigger { get; set; }
}
