namespace SmartDoorApi.Dtos;

public record RecordingDto(
    string Id,
    string DeviceId,
    DateTime StartedAt,
    int DurationSeconds,
    long FileSizeBytes,
    string Trigger
);

public record StartRecordingRequest(string DeviceId, string Trigger = "Manual");
