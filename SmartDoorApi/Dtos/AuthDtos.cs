namespace SmartDoorApi.Dtos;

public record LoginRequest(string Email, string Password);

public record LoginResponse(string Id, string Email, string DisplayName, string Token);
