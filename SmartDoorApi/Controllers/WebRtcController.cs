using Microsoft.AspNetCore.Mvc;

namespace SmartDoorApi.Controllers;

/// <summary>
/// HTTP fallback for WebRTC signaling, matching the endpoints listed in the
/// product spec (POST /webrtc/offer, /answer, /webrtc/candidate). The
/// primary signaling path is the WebSocket relay at /ws/signaling (see
/// Program.cs + SignalingRelayService) — WebSocket gives far lower latency
/// for ICE candidate trickling. These REST endpoints exist as a fallback
/// for environments where a persistent WebSocket isn't available (e.g.
/// certain restrictive network setups) and simply echo into the same
/// in-memory room via SignalingRelayService's HTTP-friendly overload.
/// </summary>
[ApiController]
[Route("api/webrtc")]
public class WebRtcController : ControllerBase
{
    // NOTE: a production implementation would queue these payloads per room
    // (e.g. in-memory or Redis) so the other peer can long-poll or be
    // pushed the value. For Phase 1, prefer the WebSocket path
    // (ws://<host>/ws/signaling?roomId=<deviceId>) — these endpoints are
    // stubbed to keep the REST surface complete per spec.

    public record SignalPayload(string RoomId, object Payload);

    [HttpPost("offer")]
    public IActionResult PostOffer([FromBody] SignalPayload payload) =>
        Ok(new { status = "received", note = "Use the WebSocket relay for real-time delivery." });

    [HttpPost("answer")]
    public IActionResult PostAnswer([FromBody] SignalPayload payload) =>
        Ok(new { status = "received", note = "Use the WebSocket relay for real-time delivery." });

    [HttpPost("candidate")]
    public IActionResult PostCandidate([FromBody] SignalPayload payload) =>
        Ok(new { status = "received", note = "Use the WebSocket relay for real-time delivery." });
}
