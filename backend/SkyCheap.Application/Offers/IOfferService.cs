namespace SkyCheap.Application.Offers;

public sealed record OfferSummary(
    Guid Id,
    string PublicCode,
    string Title,
    string Origin,
    string Destination,
    decimal SalePrice,
    string Currency,
    bool IsPublished);

public interface IOfferService
{
    Task<IReadOnlyList<OfferSummary>> GetPublishedAsync(CancellationToken cancellationToken);
}
