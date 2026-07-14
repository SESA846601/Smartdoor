using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SmartDoorApi.Data;
using SmartDoorApi.Dtos;
using SmartDoorApi.Models;

namespace SmartDoorApi.Controllers;

[ApiController]
[Route("api")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    public AuthController(AppDbContext db) => _db = db;

    /// <summary>
    /// Temporary local login: any non-empty email/password succeeds and
    /// either finds or creates a matching user record. Returns a placeholder
    /// token (not a real JWT) — Flutter's AuthRepositoryImpl already stores
    /// whatever comes back in the `token` field, so swapping this for real
    /// JWT issuance later requires no client changes.
    /// </summary>
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest("Email and password are required.");
        }

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == request.Email);
        if (user is null)
        {
            user = new User { Email = request.Email, DisplayName = request.Email.Split('@')[0] };
            _db.Users.Add(user);
            await _db.SaveChangesAsync();
        }

        // TODO: replace with real JWT (Microsoft.AspNetCore.Authentication.JwtBearer
        // is already referenced in the .csproj for when this is wired up).
        var placeholderToken = $"dev-token-{user.Id}";

        return Ok(new LoginResponse(user.Id, user.Email, user.DisplayName, placeholderToken));
    }
}
