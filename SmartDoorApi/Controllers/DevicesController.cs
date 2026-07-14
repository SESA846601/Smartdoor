using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartDoorApi.Data;
using SmartDoorApi.Dtos;

namespace SmartDoorApi.Controllers;

[ApiController]
[Route("api")]
public class DevicesController : ControllerBase
{
    private readonly AppDbContext _db;
    public DevicesController(AppDbContext db) => _db = db;

    [HttpGet("devices")]
    public async Task<ActionResult<List<DeviceDto>>> GetDevices()
    {
        var devices = await _db.Devices.ToListAsync();
        return Ok(devices.Select(ToDto));
    }

    [HttpGet("device/status")]
    public async Task<ActionResult<DeviceDto>> GetDeviceStatus([FromQuery] string deviceId)
    {
        var device = await _db.Devices.FirstOrDefaultAsync(d => d.Id == deviceId);
        if (device is null) return NotFound();
        return Ok(ToDto(device));
    }

    private static DeviceDto ToDto(Models.Device d) => new(
        d.Id, d.Name, d.Status.ToString(), d.BatteryPercent,
        d.StorageUsedMb, d.StorageLimitMb, d.CameraActive, d.FirmwareVersion, d.LastSeen
    );
}
