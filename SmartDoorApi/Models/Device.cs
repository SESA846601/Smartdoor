namespace SmartDoorApi.Models;

public enum DeviceConnectionStatus { Online, Offline, Connecting }

/// <summary>
/// A registered smart door device. Today this is always a phone running the
/// app's "Door Device" role; later it represents a Raspberry Pi or custom
/// board. This model intentionally has no camera-specific fields — the
/// camera implementation detail lives entirely on the device/client side.
/// </summary>
public class Device
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Name { get; set; } = string.Empty;
    public string OwnerUserId { get; set; } = string.Empty;
    public DeviceConnectionStatus Status { get; set; } = DeviceConnectionStatus.Offline;
    public int BatteryPercent { get; set; } // mocked until real hardware reports it
    public double StorageUsedMb { get; set; }
    public double StorageLimitMb { get; set; } = 8192;
    public bool CameraActive { get; set; }
    public string FirmwareVersion { get; set; } = "app-prototype-0.1.0";
    public DateTime LastSeen { get; set; } = DateTime.UtcNow;
}
