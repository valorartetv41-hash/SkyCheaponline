using System.Net.Http.Headers;
using System.Text.Json;
using Microsoft.Extensions.Options;
using SkyCheap.Application.Flights;

namespace SkyCheap.Infrastructure.Providers;

public sealed class LiveFlightOptions
{
    public const string SectionName = "LiveFlights";

    public string? FeedUrl { get; set; }
    public string? AccessToken { get; set; }
}

public sealed class LiveFlightFeedNotConfiguredException()
    : Exception("A normalized airline live-flight feed is not configured.");

public sealed class LiveFlightFeedException(string message, Exception? innerException = null)
    : Exception(message, innerException);

public sealed class ConfiguredLiveFlightProvider(
    HttpClient httpClient,
    IOptions<LiveFlightOptions> options) : ILiveFlightProvider
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly HttpClient _httpClient = httpClient;
    private readonly LiveFlightOptions _options = options.Value;

    public async Task<IReadOnlyList<LiveFlight>> GetFlightsAsync(CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_options.FeedUrl)
            || !Uri.TryCreate(_options.FeedUrl, UriKind.Absolute, out var feedUri)
            || feedUri.Scheme != Uri.UriSchemeHttps)
        {
            throw new LiveFlightFeedNotConfiguredException();
        }

        using var request = new HttpRequestMessage(HttpMethod.Get, feedUri);
        if (!string.IsNullOrWhiteSpace(_options.AccessToken))
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _options.AccessToken);

        using var response = await _httpClient.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
            throw new LiveFlightFeedException($"The airline live-flight feed returned HTTP {(int)response.StatusCode}.");

        try
        {
            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            var feed = await JsonSerializer.DeserializeAsync<LiveFlightFeedResponse>(
                stream,
                JsonOptions,
                cancellationToken);
            if (feed?.Flights is null)
                throw new JsonException("The live-flight feed must include a flights array.");
            if (feed.Flights.Count > 1000)
                throw new JsonException("The live-flight feed exceeded the 1000-flight limit.");

            return feed.Flights.Select(ValidateFlight).ToArray();
        }
        catch (JsonException exception)
        {
            throw new LiveFlightFeedException("The airline live-flight feed returned an invalid response.", exception);
        }
    }

    private static LiveFlight ValidateFlight(LiveFlight flight)
    {
        if (string.IsNullOrWhiteSpace(flight.Id)
            || !double.IsFinite(flight.Latitude)
            || flight.Latitude is < -90 or > 90
            || !double.IsFinite(flight.Longitude)
            || flight.Longitude is < -180 or > 180
            || flight.AltitudeMeters is { } altitude && (!double.IsFinite(altitude) || altitude < 0)
            || flight.SpeedKph is { } speed && (!double.IsFinite(speed) || speed < 0)
            || flight.HeadingDegrees is { } heading && (!double.IsFinite(heading) || heading is < 0 or >= 360))
        {
            throw new LiveFlightFeedException("The airline live-flight feed contains invalid flight coordinates or metrics.");
        }

        return flight;
    }

    private sealed record LiveFlightFeedResponse(IReadOnlyList<LiveFlight>? Flights);
}
