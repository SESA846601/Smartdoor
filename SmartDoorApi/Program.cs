using System.Net.WebSockets;
using Microsoft.EntityFrameworkCore;
using SmartDoorApi.Data;
using SmartDoorApi.Services;

var builder = WebApplication.CreateBuilder(args);

// ---------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// SQLite today. To move to PostgreSQL: swap this for
//   options.UseNpgsql(builder.Configuration.GetConnectionString("Postgres"))
// after adding the Npgsql.EntityFrameworkCore.PostgreSQL package — no
// controller or model code needs to change.
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Default") ?? "Data Source=smartdoor.db"));

builder.Services.AddSingleton<SignalingRelayService>();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        // Wide open for local development against an emulator/device on the
        // same LAN. Lock this down to known origins before production.
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
    });
});

var app = builder.Build();

// Auto-migrate/create the SQLite DB on startup for Phase 1 convenience.
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();
app.UseWebSockets();

// ---------------------------------------------------------------------
// WebRTC signaling relay: ws://<host>/ws/signaling?roomId=<deviceId>
// ---------------------------------------------------------------------
app.Map("/ws/signaling", async context =>
{
    if (!context.WebSockets.IsWebSocketRequest)
    {
        context.Response.StatusCode = StatusCodes.Status400BadRequest;
        return;
    }

    var roomId = context.Request.Query["roomId"].ToString();
    if (string.IsNullOrWhiteSpace(roomId))
    {
        context.Response.StatusCode = StatusCodes.Status400BadRequest;
        await context.Response.WriteAsync("roomId query parameter is required.");
        return;
    }

    var relay = context.RequestServices.GetRequiredService<SignalingRelayService>();
    using var socket = await context.WebSockets.AcceptWebSocketAsync();
    await relay.HandleConnectionAsync(roomId, socket, context.RequestAborted);
});

app.MapControllers();

app.Run();
