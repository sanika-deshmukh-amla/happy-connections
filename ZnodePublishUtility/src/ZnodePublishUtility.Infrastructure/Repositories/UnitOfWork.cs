using Microsoft.EntityFrameworkCore.Storage;
using ZnodePublishUtility.Core.Entities;
using ZnodePublishUtility.Core.Interfaces;
using ZnodePublishUtility.Infrastructure.Data;

namespace ZnodePublishUtility.Infrastructure.Repositories;

/// <summary>
/// Unit of Work implementation for coordinating repository operations
/// </summary>
public class UnitOfWork : IUnitOfWork
{
    private readonly PublishDbContext _context;
    private IDbContextTransaction? _transaction;
    private bool _disposed;

    private IRepository<Catalog>? _catalogs;
    private IRepository<Store>? _stores;
    private IRepository<Portal>? _portals;
    private IRepository<PublishJob>? _publishJobs;
    private IRepository<PublishLog>? _publishLogs;
    private IRepository<PublishHistory>? _publishHistories;

    public UnitOfWork(PublishDbContext context)
    {
        _context = context;
    }

    public IRepository<Catalog> Catalogs => 
        _catalogs ??= new Repository<Catalog>(_context);

    public IRepository<Store> Stores => 
        _stores ??= new Repository<Store>(_context);

    public IRepository<Portal> Portals => 
        _portals ??= new Repository<Portal>(_context);

    public IRepository<PublishJob> PublishJobs => 
        _publishJobs ??= new Repository<PublishJob>(_context);

    public IRepository<PublishLog> PublishLogs => 
        _publishLogs ??= new Repository<PublishLog>(_context);

    public IRepository<PublishHistory> PublishHistories => 
        _publishHistories ??= new Repository<PublishHistory>(_context);

    public async Task<int> SaveChangesAsync()
    {
        return await _context.SaveChangesAsync();
    }

    public async Task BeginTransactionAsync()
    {
        _transaction = await _context.Database.BeginTransactionAsync();
    }

    public async Task CommitTransactionAsync()
    {
        if (_transaction != null)
        {
            await _transaction.CommitAsync();
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    public async Task RollbackTransactionAsync()
    {
        if (_transaction != null)
        {
            await _transaction.RollbackAsync();
            await _transaction.DisposeAsync();
            _transaction = null;
        }
    }

    protected virtual void Dispose(bool disposing)
    {
        if (!_disposed)
        {
            if (disposing)
            {
                _transaction?.Dispose();
                _context.Dispose();
            }
            _disposed = true;
        }
    }

    public void Dispose()
    {
        Dispose(true);
        GC.SuppressFinalize(this);
    }
}
