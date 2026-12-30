-- SkyCheapDB — esquema inicial ilustrativo para Azure SQL / SQL Server.
-- Ejecutar en una base de datos vacía tras revisar convenciones y requisitos legales.

CREATE SCHEMA identity;
GO
CREATE SCHEMA crm;
GO
CREATE SCHEMA sales;
GO
CREATE SCHEMA booking;
GO
CREATE SCHEMA finance;
GO
CREATE SCHEMA hr;
GO
CREATE SCHEMA loyalty;
GO
CREATE SCHEMA audit;
GO

CREATE TABLE identity.Users (
    Id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Users PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
    Email NVARCHAR(320) NOT NULL,
    DisplayName NVARCHAR(160) NOT NULL,
    Status NVARCHAR(30) NOT NULL DEFAULT 'Pending',
    CreatedAt DATETIMEOFFSET NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Users_Email UNIQUE (Email)
);
GO

CREATE TABLE crm.MemberProfiles (
    UserId UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_MemberProfiles PRIMARY KEY,
    MemberCode NVARCHAR(32) NOT NULL,
    MembershipTier NVARCHAR(20) NOT NULL DEFAULT 'Standard',
    Phone NVARCHAR(40) NULL,
    CountryCode CHAR(2) NULL,
    CONSTRAINT FK_MemberProfiles_Users FOREIGN KEY (UserId) REFERENCES identity.Users(Id),
    CONSTRAINT UQ_MemberProfiles_MemberCode UNIQUE (MemberCode)
);
GO

CREATE TABLE sales.CommercialOffers (
    Id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_CommercialOffers PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
    PublicCode NVARCHAR(40) NOT NULL,
    SellerUserId UNIQUEIDENTIFIER NULL,
    Title NVARCHAR(200) NOT NULL,
    OriginCode NVARCHAR(8) NOT NULL,
    DestinationCode NVARCHAR(8) NOT NULL,
    SalePrice DECIMAL(18,2) NOT NULL,
    Currency CHAR(3) NOT NULL DEFAULT 'EUR',
    Status NVARCHAR(30) NOT NULL DEFAULT 'Draft',
    CreatedAt DATETIMEOFFSET NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_CommercialOffers_PublicCode UNIQUE (PublicCode),
    CONSTRAINT FK_CommercialOffers_Seller FOREIGN KEY (SellerUserId) REFERENCES identity.Users(Id),
    CONSTRAINT CK_CommercialOffers_SalePrice CHECK (SalePrice >= 0)
);
GO

CREATE TABLE booking.Bookings (
    Id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_Bookings PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
    PublicCode NVARCHAR(40) NOT NULL,
    CustomerUserId UNIQUEIDENTIFIER NOT NULL,
    OfferId UNIQUEIDENTIFIER NULL,
    TotalAmount DECIMAL(18,2) NOT NULL,
    Currency CHAR(3) NOT NULL DEFAULT 'EUR',
    Status NVARCHAR(30) NOT NULL DEFAULT 'Draft',
    IdempotencyKey NVARCHAR(100) NULL,
    CreatedAt DATETIMEOFFSET NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Bookings_PublicCode UNIQUE (PublicCode),
    CONSTRAINT FK_Bookings_Customer FOREIGN KEY (CustomerUserId) REFERENCES identity.Users(Id),
    CONSTRAINT FK_Bookings_Offer FOREIGN KEY (OfferId) REFERENCES sales.CommercialOffers(Id),
    CONSTRAINT CK_Bookings_TotalAmount CHECK (TotalAmount >= 0)
);
GO
CREATE UNIQUE INDEX UX_Bookings_IdempotencyKey
ON booking.Bookings(IdempotencyKey)
WHERE IdempotencyKey IS NOT NULL;
GO

CREATE TABLE finance.LedgerEntries (
    Id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_LedgerEntries PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
    BookingId UNIQUEIDENTIFIER NULL,
    EntryType NVARCHAR(40) NOT NULL,
    Amount DECIMAL(18,2) NOT NULL,
    Currency CHAR(3) NOT NULL,
    Reference NVARCHAR(100) NOT NULL,
    CreatedAt DATETIMEOFFSET NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_LedgerEntries_Booking FOREIGN KEY (BookingId) REFERENCES booking.Bookings(Id)
);
GO

CREATE TABLE audit.AuditLogs (
    Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_AuditLogs PRIMARY KEY,
    ActorUserId UNIQUEIDENTIFIER NULL,
    Action NVARCHAR(120) NOT NULL,
    ResourceType NVARCHAR(80) NOT NULL,
    ResourceId NVARCHAR(100) NULL,
    MetadataJson NVARCHAR(MAX) NULL,
    CreatedAt DATETIMEOFFSET NOT NULL DEFAULT SYSUTCDATETIME()
);
GO
