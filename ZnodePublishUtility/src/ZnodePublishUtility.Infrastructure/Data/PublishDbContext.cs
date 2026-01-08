using Microsoft.EntityFrameworkCore;
using ZnodePublishUtility.Core.Entities;

namespace ZnodePublishUtility.Infrastructure.Data;

/// <summary>
/// Entity Framework Core DbContext for ZnodePublishUtility
/// </summary>
public class PublishDbContext : DbContext
{
    public PublishDbContext(DbContextOptions<PublishDbContext> options) : base(options)
    {
    }

    public DbSet<Catalog> Catalogs => Set<Catalog>();
    public DbSet<Store> Stores => Set<Store>();
    public DbSet<Portal> Portals => Set<Portal>();
    public DbSet<PublishJob> PublishJobs => Set<PublishJob>();
    public DbSet<PublishLog> PublishLogs => Set<PublishLog>();
    public DbSet<PublishHistory> PublishHistories => Set<PublishHistory>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Catalog configuration
        modelBuilder.Entity<Catalog>(entity =>
        {
            entity.ToTable("ZnodeCatalog");
            entity.HasKey(e => e.CatalogId);
            entity.Property(e => e.CatalogName).IsRequired().HasMaxLength(200);
            entity.HasIndex(e => e.CatalogName);
        });

        // Store configuration
        modelBuilder.Entity<Store>(entity =>
        {
            entity.ToTable("ZnodeStore");
            entity.HasKey(e => e.StoreId);
            entity.Property(e => e.StoreName).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Domain).IsRequired().HasMaxLength(255);
            entity.HasIndex(e => e.StoreName);
            entity.HasIndex(e => e.Domain);
            
            entity.HasOne(e => e.Catalog)
                .WithMany()
                .HasForeignKey(e => e.CatalogId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Portal configuration
        modelBuilder.Entity<Portal>(entity =>
        {
            entity.ToTable("ZnodePortal");
            entity.HasKey(e => e.PortalId);
            entity.Property(e => e.PortalName).IsRequired().HasMaxLength(200);
            entity.HasIndex(e => e.PortalName);
            
            entity.HasOne(e => e.Store)
                .WithMany(s => s.Portals)
                .HasForeignKey(e => e.StoreId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // PublishJob configuration
        modelBuilder.Entity<PublishJob>(entity =>
        {
            entity.ToTable("ZnodePublishJob");
            entity.HasKey(e => e.JobId);
            entity.Property(e => e.CorrelationId).HasMaxLength(50);
            entity.Property(e => e.CurrentStage).HasMaxLength(100);
            entity.Property(e => e.TargetName).HasMaxLength(200);
            entity.HasIndex(e => e.Status);
            entity.HasIndex(e => e.StartTime);
            entity.HasIndex(e => e.CorrelationId);

            entity.HasOne(e => e.Catalog)
                .WithMany(c => c.PublishJobs)
                .HasForeignKey(e => e.CatalogId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.Store)
                .WithMany(s => s.PublishJobs)
                .HasForeignKey(e => e.StoreId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.Portal)
                .WithMany(p => p.PublishJobs)
                .HasForeignKey(e => e.PortalId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // PublishLog configuration
        modelBuilder.Entity<PublishLog>(entity =>
        {
            entity.ToTable("ZnodePublishLog");
            entity.HasKey(e => e.LogId);
            entity.Property(e => e.Message).IsRequired().HasMaxLength(500);
            entity.Property(e => e.Details).HasMaxLength(2000);
            entity.HasIndex(e => e.JobId);
            entity.HasIndex(e => e.Timestamp);
            entity.HasIndex(e => e.Level);

            entity.HasOne(e => e.Job)
                .WithMany(j => j.Logs)
                .HasForeignKey(e => e.JobId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // PublishHistory configuration
        modelBuilder.Entity<PublishHistory>(entity =>
        {
            entity.ToTable("ZnodePublishHistory");
            entity.HasKey(e => e.HistoryId);
            entity.Property(e => e.TargetName).HasMaxLength(200);
            entity.Property(e => e.CorrelationId).HasMaxLength(50);
            entity.HasIndex(e => e.OriginalJobId);
            entity.HasIndex(e => e.StartTime);
            entity.HasIndex(e => e.FinalStatus);
            entity.HasIndex(e => e.PublishType);
        });
    }
}
