using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartDoorApi.Data;
using SmartDoorApi.Dtos;
using SmartDoorApi.Models;

namespace SmartDoorApi.Controllers;

/// <summary>
/// Recording *metadata* only — the video files themselves live on the Home
/// Owner's device local storage (see product requirement: "Local device
/// storage only, no cloud storage"). This lets a future multi-device /
/// multi-viewer scenario query "what recordings exist" without the backend
/// ever touching video bytes.
/// </summary>
[ApiController]
[Route("api")]
public class RecordingsController : ControllerBase
{
    private readonly AppDbContext _db;
    public RecordingsController(AppDbContext db) => _db = db;

    [HttpGet("recordings")]
    public async Task<ActionResult<List<RecordingDto>>> GetRecordings([FromQuery] string? deviceId)
    {
        var query = _db.Recordings.AsQueryable();
        if (!string.IsNullOrEmpty(deviceId)) query = query.Where(r => r.DeviceId == deviceId);
        var recordings = await query.OrderByDescending(r => r.StartedAt).ToListAsync();
        return Ok(recordings.Select(ToDto));
    }

    [HttpPost("recording/start")]
    public async Task<ActionResult<RecordingDto>> StartRecording([FromBody] StartRecordingRequest request)
    {
        var trigger = Enum.TryParse<RecordingTrigger>(request.Trigger, true, out var t) ? t : RecordingTrigger.Manual;
        var recording = new Recording
        {
            DeviceId = request.DeviceId,
            StartedAt = DateTime.UtcNow,
            DurationSeconds = 0,
            FileSizeBytes = 0,
            Trigger = trigger,
        };
        _db.Recordings.Add(recording);
        await _db.SaveChangesAsync();
        return Ok(ToDto(recording));
    }

    [HttpPost("recording/stop")]
    public async Task<IActionResult> StopRecording([FromQuery] string recordingId, [FromQuery] int durationSeconds, [FromQuery] long fileSizeBytes)
    {
        var recording = await _db.Recordings.FindAsync(recordingId);
        if (recording is null) return NotFound();
        recording.DurationSeconds = durationSeconds;
        recording.FileSizeBytes = fileSizeBytes;
        await _db.SaveChangesAsync();
        return Ok(ToDto(recording));
    }

    [HttpDelete("recording/{id}")]
    public async Task<IActionResult> DeleteRecording(string id)
    {
        var recording = await _db.Recordings.FindAsync(id);
        if (recording is null) return NotFound();
        _db.Recordings.Remove(recording);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    private static RecordingDto ToDto(Recording r) =>
        new(r.Id, r.DeviceId, r.StartedAt, r.DurationSeconds, r.FileSizeBytes, r.Trigger.ToString());
}
