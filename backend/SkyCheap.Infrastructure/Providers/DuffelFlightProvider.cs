using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SkyCheap.Application.Flights;

namespace SkyCheap.Infrastructure.Providers;

public sealed class DuffelOptions
{
    public const string SectionName = "Duffel";

    public string? AccessToken { get; set; }
}

public sealed class DuffelNotConfiguredException : Exception
{
    public DuffelNotConfiguredException()
        : base("Duffel is not configured. Set Duffel:AccessToken on the API server.")
    {
    }
}

public sealed class DuffelApiException(HttpStatusCode statusCode, string? requestId)
    : Exception($"Duffel returned HTTP {(int)statusCode}.")
{
    public HttpStatusCode StatusCode { get; } = statusCode;
    public string? RequestId { get; } = requestId;
}

public sealed class DuffelFlightProvider(
    HttpClient httpClient,
    IOptions<DuffelOptions> options,
    ILogger<DuffelFlightProvider> logger) : IFlightProvider
{
    private readonly HttpClient _httpClient = httpClient;
    private readonly DuffelOptions _options = options.Value;
    private readonly ILogger<DuffelFlightProvider> _logger = logger;

    public string Name => "Duffel";

    public async Task<IReadOnlyList<FlightOfferDto>> SearchAsync(
        FlightSearchQuery query,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_options.AccessToken))
            throw new DuffelNotConfiguredException();

        using var request = new HttpRequestMessage(HttpMethod.Post, "air/offer_requests?return_offers=true");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.AccessToken);
        request.Content = new StringContent(
            JsonSerializer.Serialize(new
            {
                data = new
                {
                    slices = new[]
                    {
                        new
                        {
                            origin = query.Origin,
                            destination = query.Destination,
                            departure_date = query.DepartureDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture)
                        }
                    },
                    passengers = Enumerable.Range(0, query.Adults).Select(_ => new { type = "adult" }),
                    cabin_class = "economy",
                    max_connections = 2
                }
            }),
            Encoding.UTF8,
            "application/json");

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            var requestId = response.Headers.TryGetValues("Duffel-Request-Id", out var values)
                ? values.FirstOrDefault()
                : null;
            _logger.LogWarning("Duffel offer search failed with HTTP {StatusCode}; request {RequestId}",
                (int)response.StatusCode, requestId);
            throw new DuffelApiException(response.StatusCode, requestId);
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
        var offers = document.RootElement.GetProperty("data").GetProperty("offers");

        return offers.EnumerateArray()
            .Select(MapOffer)
            .ToArray();
    }

    private static FlightOfferDto MapOffer(JsonElement offer)
    {
        var slice = offer.GetProperty("slices")[0];
        var segments = slice.GetProperty("segments");
        var firstSegment = segments[0];
        var lastSegment = segments[segments.GetArrayLength() - 1];

        return new FlightOfferDto(
            Provider: "Duffel",
            ProviderOfferId: offer.GetProperty("id").GetString()
                ?? throw new JsonException("Duffel offer is missing its id."),
            Airline: offer.GetProperty("owner").GetProperty("name").GetString()
                ?? "Airline",
            Origin: slice.GetProperty("origin").GetProperty("iata_code").GetString()
                ?? throw new JsonException("Duffel offer is missing its origin."),
            Destination: slice.GetProperty("destination").GetProperty("iata_code").GetString()
                ?? throw new JsonException("Duffel offer is missing its destination."),
            Departure: DateTimeOffset.Parse(
                firstSegment.GetProperty("departing_at").GetString()!,
                CultureInfo.InvariantCulture),
            Arrival: DateTimeOffset.Parse(
                lastSegment.GetProperty("arriving_at").GetString()!,
                CultureInfo.InvariantCulture),
            TotalPrice: decimal.Parse(
                offer.GetProperty("total_amount").GetString()!,
                CultureInfo.InvariantCulture),
            Currency: offer.GetProperty("total_currency").GetString()
                ?? throw new JsonException("Duffel offer is missing its currency."));
    }
}
