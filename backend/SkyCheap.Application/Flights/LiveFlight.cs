namespace SkyCheap.Application.Flights;

public sealed record LiveFlight(
    string Id,
    string? Callsign,
    string? Airline,
    string? Origin,
    string? Destination,
    double Latitude,
    double Longitude,
    double? AltitudeMeters,
    double? SpeedKph,
    double? HeadingDegrees,
    DateTimeOffset UpdatedAt);

public interface ILiveFlightProvider
{
    Task<IReadOnlyList<LiveFlight>> GetFlightsAsync(CancellationToken cancellationToken);
}
