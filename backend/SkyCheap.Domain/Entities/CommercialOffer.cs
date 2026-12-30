namespace SkyCheap.Domain.Entities;

public sealed class CommercialOffer
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string PublicCode { get; set; } = $"SKC-OFR-{DateTime.UtcNow:yyyy}-{Random.Shared.Next(100000, 999999)}";
    public string Title { get; set; } = string.Empty;
    public string Origin { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public decimal SalePrice { get; set; }
    public string Currency { get; set; } = "EUR";
    public bool IsPublished { get; set; }
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}
