# ZnodePublishUtility

A .NET Core 8.0 Web API for managing Znode Publish operations including Catalog, Store, and CMS publishing with real-time progress tracking via SignalR.

## Project Structure

```
ZnodePublishUtility/
├── src/
│   ├── ZnodePublishUtility.API/          # Web API layer
│   │   ├── Controllers/                   # API Controllers
│   │   ├── Hubs/                          # SignalR Hubs
│   │   ├── Middleware/                    # Custom middleware
│   │   └── Program.cs                     # Application entry point
│   │
│   ├── ZnodePublishUtility.Core/          # Domain layer
│   │   ├── Entities/                      # Domain models
│   │   ├── DTOs/                          # Data transfer objects
│   │   ├── Interfaces/                    # Service interfaces
│   │   ├── Enums/                         # Enumerations
│   │   └── Validators/                    # FluentValidation validators
│   │
│   └── ZnodePublishUtility.Infrastructure/ # Infrastructure layer
│       ├── Data/                          # EF Core DbContext
│       ├── Repositories/                  # Data repositories
│       ├── Services/                      # Service implementations
│       └── ElasticSearch/                 # ES integration
│
└── ZnodePublishUtility.sln               # Solution file
```

## Features

- **Catalog Publishing**: Trigger and monitor Elasticsearch indexing for product catalogs
- **Store Publishing**: Sync store configurations and themes
- **CMS Publishing**: Publish portal content with mandatory portal context
- **Real-time Updates**: SignalR hub for live progress tracking
- **Comprehensive Logging**: Serilog-based logging with multiple sinks
- **Publish History**: Track all publish operations with detailed logs

## Getting Started

### Prerequisites

- .NET 8.0 SDK
- SQL Server (or SQL Server Express)
- Elasticsearch 7.x (optional, for full functionality)

### Configuration

Update `appsettings.json` with your connection strings:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.;Database=ZnodePublishUtility;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "ElasticSearch": {
    "Uri": "http://localhost:9200"
  }
}
```

### Running the Application

```bash
cd ZnodePublishUtility
dotnet restore
dotnet ef database update --project src/ZnodePublishUtility.Infrastructure --startup-project src/ZnodePublishUtility.API
dotnet run --project src/ZnodePublishUtility.API
```

### API Documentation

Swagger UI is available at: `https://localhost:5001/swagger`

## API Endpoints

### Catalogs
- `GET /api/catalogs` - List all catalogs
- `GET /api/catalogs/{id}` - Get catalog by ID
- `POST /api/catalogs/{id}/publish` - Trigger catalog publish

### Stores
- `GET /api/stores` - List all stores
- `GET /api/stores/{id}` - Get store by ID
- `POST /api/stores/{id}/publish` - Trigger store publish

### Portals (CMS)
- `GET /api/portals` - List all portals
- `GET /api/portals/{id}` - Get portal by ID
- `POST /api/portals/{id}/publish` - Trigger CMS publish

### Publish Jobs
- `GET /api/publish-jobs` - List all active jobs
- `GET /api/publish-jobs/{id}` - Get job details with logs
- `POST /api/publish-jobs/{id}/cancel` - Cancel a running job

### Publish History
- `GET /api/publish-history` - List publish history with filtering
- `GET /api/publish-history/{id}` - Get detailed history with logs

### SignalR Hub
- `/hubs/publish` - Real-time publish progress updates

## License

MIT License
