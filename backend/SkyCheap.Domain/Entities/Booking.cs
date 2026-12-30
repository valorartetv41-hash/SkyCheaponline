namespace SkyCheap.Domain.Entities;

public enum BookingStatus
{
    Draft,
    PendingPayment,
    Confirmed,
    Ticketed,
    Cancelled,
    Refunded
}

public sealed class Booking
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string PublicCode { get; set; } = $"SKC-BKG-{DateTime.UtcNow:yyyy}-{Random.Shared.Next(100000, 999999)}";
    public Guid CustomerId { get; set; }
    public decimal TotalAmount { get; set; }
    public string Currency { get; set; } = "EUR";
    public BookingStatus Status { get; set; } = BookingStatus.Draft;
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}
