using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using SkyCheap.Application.Flights;
using SkyCheap.Application.Settings;
using SkyCheap.Infrastructure.Persistence;
using SkyCheap.Infrastructure.Providers;

namespace SkyCheap.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddSkyCheapInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.Configure<DuffelOptions>(configuration.GetSection(DuffelOptions.SectionName));
        services.Configure<LiveFlightOptions>(configuration.GetSection(LiveFlightOptions.SectionName));
        services.AddSingleton<ISiteSettingsStore>(serviceProvider =>
        {
            var environment = serviceProvider.GetRequiredService<IHostEnvironment>();
            var filePath = configuration["SiteSettings:FilePath"]
                ?? Path.Combine(environment.ContentRootPath, "App_Data", "site-settings.json");
            return new JsonSiteSettingsStore(filePath);
        });
        services.AddHttpClient<DuffelFlightProvider>(client =>
        {
            client.BaseAddress = new Uri("https://api.duffel.com/");
            client.Timeout = TimeSpan.FromSeconds(30);
            client.DefaultRequestHeaders.Accept.ParseAdd("application/json");
            client.DefaultRequestHeaders.Add("Duffel-Version", "v2");
        });
        services.AddTransient<IFlightProvider>(provider => provider.GetRequiredService<DuffelFlightProvider>());
        services.AddTransient<IAirportSearchProvider>(provider => provider.GetRequiredService<DuffelFlightProvider>());
        services.AddHttpClient<ILiveFlightProvider, ConfiguredLiveFlightProvider>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(10);
            client.DefaultRequestHeaders.Accept.ParseAdd("application/json");
        });

        return services;
    }
}
