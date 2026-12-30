namespace SkyCheap.Application.Flights;

public sealed record FlightSearchQuery(
    string Origin,
    string Destination,
    DateOnly DepartureDate,
    int Adults = 1);

public sealed record FlightOfferDto(
    string Provider,
    string ProviderOfferId,
    string Airline,
    string Origin,
    string Destination,
    DateTimeOffset Departure,
    DateTimeOffset Arrival,
    decimal TotalPrice,
    string Currency);

public sealed record AirportSuggestion(
    string IataCode,
    string Name,
    string? City,
    string? CountryCode,
    double? Latitude,
    double? Longitude);

public interface IAirportSearchProvider
{
    Task<IReadOnlyList<AirportSuggestion>> SearchAirportsAsync(
        string query,
        CancellationToken cancellationToken);
}

public interface IFlightProvider : IAirportSearchProvider
{
    string Name { get; }
    Task<IReadOnlyList<FlightOfferDto>> SearchAsync(
        FlightSearchQuery query,
        CancellationToken cancellationToken);
}
