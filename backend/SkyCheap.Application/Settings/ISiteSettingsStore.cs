namespace SkyCheap.Application.Settings;

public sealed record TravelBackgroundSettings(
    bool Enabled,
    string? VideoUrl,
    DateTimeOffset UpdatedAt)
{
    public IReadOnlyList<string> VideoUrls { get; init; } = [];
}

public interface ISiteSettingsStore
{
    Task<TravelBackgroundSettings> GetTravelBackgroundAsync(CancellationToken cancellationToken);
    Task<TravelBackgroundSettings> SaveTravelBackgroundAsync(
        bool enabled,
        IReadOnlyList<string> videoUrls,
        CancellationToken cancellationToken);
}
