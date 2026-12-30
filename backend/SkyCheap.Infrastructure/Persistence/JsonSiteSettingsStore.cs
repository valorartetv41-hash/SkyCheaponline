using System.Text.Json;
using SkyCheap.Application.Settings;

namespace SkyCheap.Infrastructure.Persistence;

public sealed class JsonSiteSettingsStore(string filePath) : ISiteSettingsStore
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        WriteIndented = true
    };
    private readonly SemaphoreSlim _gate = new(1, 1);
    private readonly string _filePath = Path.GetFullPath(filePath);

    public async Task<TravelBackgroundSettings> GetTravelBackgroundAsync(
        CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            if (!File.Exists(_filePath))
                return new TravelBackgroundSettings(false, null, DateTimeOffset.UtcNow);

            var json = await File.ReadAllTextAsync(_filePath, cancellationToken);
            var settings = JsonSerializer.Deserialize<TravelBackgroundSettings>(json, JsonOptions)
                ?? throw new InvalidDataException("The stored travel background settings are empty.");
            return settings.VideoUrls.Count > 0 || string.IsNullOrWhiteSpace(settings.VideoUrl)
                ? settings
                : settings with { VideoUrls = [settings.VideoUrl] };
        }
        finally
        {
            _gate.Release();
        }
    }

    public async Task<TravelBackgroundSettings> SaveTravelBackgroundAsync(
        bool enabled,
        IReadOnlyList<string> videoUrls,
        CancellationToken cancellationToken)
    {
        await _gate.WaitAsync(cancellationToken);
        try
        {
            var normalizedUrls = videoUrls.Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
            var settings = new TravelBackgroundSettings(
                enabled,
                normalizedUrls.FirstOrDefault(),
                DateTimeOffset.UtcNow)
            {
                VideoUrls = normalizedUrls
            };
            var directory = Path.GetDirectoryName(_filePath)
                ?? throw new InvalidOperationException("The settings file path must include a directory.");
            Directory.CreateDirectory(directory);
            var temporaryPath = $"{_filePath}.{Guid.NewGuid():N}.tmp";
            await File.WriteAllTextAsync(
                temporaryPath,
                JsonSerializer.Serialize(settings, JsonOptions),
                cancellationToken);
            File.Move(temporaryPath, _filePath, overwrite: true);
            return settings;
        }
        finally
        {
            _gate.Release();
        }
    }
}
