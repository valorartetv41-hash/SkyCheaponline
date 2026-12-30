namespace SkyCheap.Application.Settings;

public sealed record TravelBackgroundSettings(
    bool Enabled,
    string? VideoUrl,
    DateTimeOffset UpdatedAt);

public interface ISiteSettingsStore
{
    Task<TravelBackgroundSettings> GetTravelBackgroundAsync(CancellationToken cancellationToken);
    Task<TravelBackgroundSettings> SaveTravelBackgroundAsync(
        bool enabled,
        string? videoUrl,
        CancellationToken cancellationToken);
}
