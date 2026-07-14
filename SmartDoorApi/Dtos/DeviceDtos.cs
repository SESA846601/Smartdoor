namespace SmartDoorApi.Dtos;

public record DeviceDto(
    string Id,
    string Name,
    string Status,
    int BatteryPercent,
    double StorageUsedMb,
    double StorageLimitMb,
    bool CameraActive,
    string FirmwareVersion,
    DateTime LastSeen
);
