using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;

namespace SmartDoorApi.Services;

/// <summary>
/// Minimal WebSocket signaling relay: peers join a "room" keyed by deviceId
/// and everything one peer sends is broadcast to the other peer(s) in the
/// same room, unmodified. The server does not parse or understand SDP/ICE
/// payloads — it is a dumb relay by design, which keeps Phase 1 simple and
/// keeps the actual WebRTC negotiation logic entirely client-side
/// (see WebRtcService in the Flutter app).
///
/// A room is expected to have exactly two members: one Door Device
/// (publisher) and one Home Owner viewer.
/// </summary>
public class SignalingRelayService
{
    private readonly ConcurrentDictionary<string, ConcurrentBag<WebSocket>> _rooms = new();

    public async Task HandleConnectionAsync(string roomId, WebSocket socket, CancellationToken cancellationToken)
    {
        var room = _rooms.GetOrAdd(roomId, _ => new ConcurrentBag<WebSocket>());
        room.Add(socket);

        var buffer = new byte[8192];
        try
        {
            while (socket.State == WebSocketState.Open)
            {
                var result = await socket.ReceiveAsync(new ArraySegment<byte>(buffer), cancellationToken);
                if (result.MessageType == WebSocketMessageType.Close)
                {
                    await socket.CloseAsync(WebSocketCloseStatus.NormalClosure, "Closed by client", cancellationToken);
                    break;
                }

                var message = Encoding.UTF8.GetString(buffer, 0, result.Count);
                await BroadcastToRoomExceptSenderAsync(roomId, socket, message, cancellationToken);
            }
        }
        finally
        {
            // ConcurrentBag doesn't support removal; rebuild the room's
            // membership excluding closed sockets. Rooms are small (2 peers)
            // so this is cheap.
            if (_rooms.TryGetValue(roomId, out var members))
            {
                var remaining = members.Where(s => s != socket && s.State == WebSocketState.Open);
                _rooms[roomId] = new ConcurrentBag<WebSocket>(remaining);
            }
        }
    }

    private async Task BroadcastToRoomExceptSenderAsync(
        string roomId, WebSocket sender, string message, CancellationToken cancellationToken)
    {
        if (!_rooms.TryGetValue(roomId, out var members)) return;
        var bytes = Encoding.UTF8.GetBytes(message);

        foreach (var member in members)
        {
            if (member == sender || member.State != WebSocketState.Open) continue;
            await member.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, true, cancellationToken);
        }
    }
}
