namespace SmartDoorApi.Models;

public class User
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Email { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;

    // Temporary local login: no password hash is checked in Phase 1.
    // TODO: add PasswordHash + real credential verification before this
    // leaves prototype status, and switch AuthController to verify it.
}
