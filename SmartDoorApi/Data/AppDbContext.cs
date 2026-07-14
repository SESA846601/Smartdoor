using Microsoft.EntityFrameworkCore;
using SmartDoorApi.Models;

namespace SmartDoorApi.Data;

/// <summary>
/// EF Core context. Provider is configured in Program.cs (SQLite for now).
/// Because every query here goes through EF Core's LINQ provider rather
/// than raw SQL, switching to Npgsql (PostgreSQL) or the Cosmos provider
/// later is a connection-string + package change, not a rewrite.
/// </summary>
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Device> Devices => Set<Device>();
    public DbSet<Recording> Recordings => Set<Recording>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        builder.Entity<Device>().HasKey(d => d.Id);
        builder.Entity<Recording>().HasKey(r => r.Id);
        builder.Entity<User>().HasKey(u => u.Id);
        builder.Entity<User>().HasIndex(u => u.Email).IsUnique();

        // Seed a mock device + user so Phase 1 has something to show
        // without needing a device-pairing flow yet.
        builder.Entity<User>().HasData(new User
        {
            Id = "user-1",
            Email = "demo@smartdoor.local",
            DisplayName = "Demo Home Owner"
        });

        builder.Entity<Device>().HasData(new Device
        {
            Id = "door-01",
            Name = "Front Door",
            OwnerUserId = "user-1",
            Status = DeviceConnectionStatus.Offline,
            BatteryPercent = 87,
            StorageUsedMb = 512,
            StorageLimitMb = 8192,
            CameraActive = false,
            LastSeen = DateTime.UtcNow
        });
    }
}
