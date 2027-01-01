using SkyCheap.Infrastructure;
using SkyCheap.Application.Flights;
using SkyCheap.Application.Settings;
using SkyCheap.Infrastructure.Providers;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOpenApi();
builder.Services.AddSkyCheapInfrastructure(builder.Configuration);
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "SkyCheapAdmin";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.Cookie.SecurePolicy = builder.Environment.IsDevelopment()
            ? CookieSecurePolicy.SameAsRequest
            : CookieSecurePolicy.Always;
        options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.SlidingExpiration = false;
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.AddPolicy("admin-login", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true
            }));
});
builder.Services.AddCors(options =>
{
    options.AddPolicy("SkyCheapFrontends", policy =>
    {
        var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? ["http://localhost:4321", "http://localhost:4322"];
        policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

if (!app.Environment.IsDevelopment())
    app.UseHttpsRedirection();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseCors("SkyCheapFrontends");
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

var api = app.MapGroup("/api/v1");

api.MapGet("/health", () => Results.Ok(new
{
    status = "ok",
    service = "SkyCheap.API",
    version = "v1",
    utc = DateTimeOffset.UtcNow
})).WithName("Health");

api.MapGet("/settings/travel-background", async (
    ISiteSettingsStore settingsStore,
    CancellationToken cancellationToken) =>
{
    var settings = await settingsStore.GetTravelBackgroundAsync(cancellationToken);
    return Results.Ok(settings);
}).WithName("GetTravelBackgroundSettings");

api.MapGet("/admin/session", () => Results.NoContent())
    .RequireAuthorization()
    .WithName("GetAdminSession");

api.MapPost("/admin/session", async (
    AdminLoginRequest request,
    HttpContext context,
    IConfiguration configuration) =>
{
    var configuredUsername = configuration["AdminAuth:Username"];
    var configuredPassword = configuration["AdminAuth:Password"];
    if (string.IsNullOrWhiteSpace(configuredUsername) || string.IsNullOrWhiteSpace(configuredPassword))
        return Results.Problem(
            title: "Admin authentication is not configured.",
            statusCode: StatusCodes.Status503ServiceUnavailable);

    if (string.IsNullOrEmpty(request.Username)
        || string.IsNullOrEmpty(request.Password)
        || !HasMatchingSecret(request.Username, configuredUsername)
        || !HasMatchingSecret(request.Password, configuredPassword))
        return Results.Unauthorized();

    var identity = new ClaimsIdentity(
        [new Claim(ClaimTypes.Name, configuredUsername), new Claim(ClaimTypes.Role, "Admin")],
        CookieAuthenticationDefaults.AuthenticationScheme);
    await context.SignInAsync(
        CookieAuthenticationDefaults.AuthenticationScheme,
        new ClaimsPrincipal(identity),
        new AuthenticationProperties { IsPersistent = false });
    return Results.NoContent();
})
    .RequireRateLimiting("admin-login")
    .WithName("CreateAdminSession");

api.MapDelete("/admin/session", async (HttpContext context) =>
{
    await context.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
    return Results.NoContent();
}).RequireAuthorization().WithName("DeleteAdminSession");

api.MapPut("/settings/travel-background", async (
    UpdateTravelBackgroundRequest request,
    ISiteSettingsStore settingsStore,
    CancellationToken cancellationToken) =>
{
    var requestedUrls = request.VideoUrls
        ?? (string.IsNullOrWhiteSpace(request.VideoUrl) ? [] : [request.VideoUrl]);
    if (requestedUrls.Count > 18)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["videoUrls"] = ["A maximum of 18 background videos can be configured."]
        });

    var normalizedUrls = new List<string>(requestedUrls.Count);
    foreach (var url in requestedUrls)
    {
        if (string.IsNullOrWhiteSpace(url))
            continue;
        if (!Uri.TryCreate(url.Trim(), UriKind.Absolute, out var videoUri)
            || videoUri.Scheme != Uri.UriSchemeHttps
            || !new[] { ".mp4", ".webm", ".ogg" }.Contains(
                Path.GetExtension(videoUri.AbsolutePath),
                StringComparer.OrdinalIgnoreCase))
        {
            return Results.ValidationProblem(new Dictionary<string, string[]>
            {
                ["videoUrls"] = ["Every background video must be an HTTPS direct URL ending in .mp4, .webm, or .ogg."]
            });
        }

        normalizedUrls.Add(videoUri.AbsoluteUri);
    }

    normalizedUrls = normalizedUrls.Distinct(StringComparer.OrdinalIgnoreCase).ToList();
    if (request.Enabled && normalizedUrls.Count == 0)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["videoUrls"] = ["At least one direct video URL is required when the background video is enabled."]
        });

    var settings = await settingsStore.SaveTravelBackgroundAsync(
        request.Enabled,
        normalizedUrls,
        cancellationToken);
    return Results.Ok(settings);
}).RequireAuthorization().WithName("UpdateTravelBackgroundSettings");

api.MapGet("/flights/live", async (
    ILiveFlightProvider provider,
    ILogger<Program> logger,
    CancellationToken cancellationToken) =>
{
    try
    {
        var flights = await provider.GetFlightsAsync(cancellationToken);
        return Results.Ok(new
        {
            source = "configured-airline-feed",
            updatedAt = DateTimeOffset.UtcNow,
            flights
        });
    }
    catch (LiveFlightFeedNotConfiguredException exception)
    {
        return Results.Problem(
            title: "Live airline flight feed is not configured.",
            detail: exception.Message,
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (LiveFlightFeedException exception)
    {
        logger.LogWarning(exception, "The configured airline live-flight feed is unavailable or invalid.");
        return Results.Problem(
            title: "The airline live-flight feed is unavailable.",
            detail: exception.Message,
            statusCode: StatusCodes.Status502BadGateway);
    }
    catch (HttpRequestException exception)
    {
        logger.LogError(exception, "Unable to reach the configured airline live-flight feed.");
        return Results.Problem(
            title: "The airline live-flight feed is unavailable.",
            statusCode: StatusCodes.Status502BadGateway);
    }
    catch (TaskCanceledException exception) when (!cancellationToken.IsCancellationRequested)
    {
        logger.LogError(exception, "Airline live-flight feed request timed out.");
        return Results.Problem(
            title: "The airline live-flight feed timed out.",
            statusCode: StatusCodes.Status504GatewayTimeout);
    }
}).WithName("GetLiveFlights");

api.MapGet("/airports/search", async (
    string q,
    IAirportSearchProvider provider,
    ILogger<Program> logger,
    CancellationToken cancellationToken) =>
{
    var query = q.Trim();
    if (query.Length is < 2 or > 100)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["q"] = ["Airport search must contain between 2 and 100 characters."]
        });

    try
    {
        var airports = await provider.SearchAirportsAsync(query, cancellationToken);
        return Results.Ok(new { airports });
    }
    catch (DuffelNotConfiguredException exception)
    {
        return Results.Problem(
            title: "Airport search is not configured.",
            detail: exception.Message,
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (DuffelApiException exception)
    {
        logger.LogWarning(exception, "Duffel airport lookup failed.");
        return Results.Problem(
            title: "The airport directory is temporarily unavailable.",
            statusCode: StatusCodes.Status502BadGateway);
    }
    catch (HttpRequestException exception)
    {
        logger.LogError(exception, "Unable to reach Duffel airport suggestions.");
        return Results.Problem(
            title: "The airport directory is temporarily unavailable.",
            statusCode: StatusCodes.Status502BadGateway);
    }
}).WithName("SearchAirports");

api.MapGet("/flights/search", async (
    string origin,
    string destination,
    DateOnly departureDate,
    IFlightProvider provider,
    ILogger<Program> logger,
    CancellationToken cancellationToken,
    int adults = 1) =>
{
    origin = origin.Trim().ToUpperInvariant();
    destination = destination.Trim().ToUpperInvariant();
    if (!IsIataCode(origin) || !IsIataCode(destination) || origin == destination)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["route"] = ["Origin and destination must be different three-letter IATA airport codes."]
        });
    if (departureDate < DateOnly.FromDateTime(DateTime.UtcNow))
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["departureDate"] = ["Departure date cannot be in the past."]
        });
    if (adults is < 1 or > 9)
        return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["adults"] = ["Passenger count must be between 1 and 9."]
        });
    try
    {
        var offers = await provider.SearchAsync(
            new FlightSearchQuery(origin, destination, departureDate, adults),
            cancellationToken);
        return Results.Ok(new
        {
            provider = provider.Name,
            origin,
            destination,
            departureDate,
            adults,
            offers
        });
    }
    catch (DuffelNotConfiguredException exception)
    {
        return Results.Problem(
            title: "Flight search is not configured",
            detail: exception.Message,
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
    catch (DuffelApiException exception)
    {
        return Results.Problem(
            title: "The flight provider could not complete the search.",
            detail: exception.RequestId is null ? null : $"Provider request ID: {exception.RequestId}",
            statusCode: StatusCodes.Status502BadGateway);
    }
    catch (HttpRequestException exception)
    {
        logger.LogError(exception, "Unable to reach Duffel.");
        return Results.Problem(
            title: "The flight provider is unavailable.",
            statusCode: StatusCodes.Status502BadGateway);
    }
    catch (TaskCanceledException exception) when (!cancellationToken.IsCancellationRequested)
    {
        logger.LogError(exception, "Duffel flight search timed out.");
        return Results.Problem(
            title: "The flight provider timed out.",
            statusCode: StatusCodes.Status504GatewayTimeout);
    }
    catch (Exception exception) when (
        exception is JsonException
            or KeyNotFoundException
            or FormatException
            or InvalidOperationException
            or IndexOutOfRangeException)
    {
        logger.LogError(exception, "Duffel returned an invalid offer response.");
        return Results.Problem(
            title: "The flight provider returned an invalid response.",
            statusCode: StatusCodes.Status502BadGateway);
    }
}).WithName("SearchFlights");

app.Run();

static bool IsIataCode(string value) =>
    value.Length == 3 && value.All(char.IsAsciiLetter);

static bool HasMatchingSecret(string provided, string expected)
{
    var providedBytes = Encoding.UTF8.GetBytes(provided);
    var expectedBytes = Encoding.UTF8.GetBytes(expected);
    return providedBytes.Length == expectedBytes.Length
        && CryptographicOperations.FixedTimeEquals(providedBytes, expectedBytes);
}

public sealed record UpdateTravelBackgroundRequest(
    bool Enabled,
    string? VideoUrl,
    IReadOnlyList<string>? VideoUrls = null);
public sealed record AdminLoginRequest(string Username, string Password);
