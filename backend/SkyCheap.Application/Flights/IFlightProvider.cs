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

public interface IFlightProvider
{
    string Name { get; }
    Task<IReadOnlyList<FlightOfferDto>> SearchAsync(
        FlightSearchQuery query,
        CancellationToken cancellationToken);
}
