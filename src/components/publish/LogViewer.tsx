import { useState, useMemo } from 'react';
import { PublishLog } from '@/types/publish';
import { apiClient, PUBLISH_API_URL } from '@/lib/api-client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { 
  Search, 
  Download, 
  Filter, 
  Info, 
  AlertTriangle, 
  XCircle, 
  CheckCircle2,
  X
} from 'lucide-react';
import { format } from 'date-fns';

interface LogViewerProps {
  logs: PublishLog[];
  title?: string;
  jobId?: string;
}

type LogLevel = PublishLog['level'];

const levelConfig: Record<LogLevel, { icon: React.ElementType; color: string; badge: 'info' | 'warning' | 'destructive' | 'success' }> = {
  info: { icon: Info, color: 'text-primary', badge: 'info' },
  warning: { icon: AlertTriangle, color: 'text-warning', badge: 'warning' },
  error: { icon: XCircle, color: 'text-destructive', badge: 'destructive' },
  success: { icon: CheckCircle2, color: 'text-success', badge: 'success' },
};

export function LogViewer({ logs, title = 'Activity Log', jobId }: LogViewerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<LogLevel[]>([]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const matchesSearch = searchQuery === '' || 
        log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (log.details?.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesFilter = activeFilters.length === 0 || activeFilters.includes(log.level);
      
      return matchesSearch && matchesFilter;
    });
  }, [logs, searchQuery, activeFilters]);

  const toggleFilter = (level: LogLevel) => {
    setActiveFilters((prev) =>
      prev.includes(level)
        ? prev.filter((l) => l !== level)
        : [...prev, level]
    );
  };

  const clearFilters = () => {
    setActiveFilters([]);
    setSearchQuery('');
  };

  const downloadCsvLogs = async () => {
    if (!jobId) return;
    try {
      await apiClient.downloadPublishLogs(jobId);
    } catch {
      // Fall back silently – user can still use Export TXT
    }
  };

  const exportLogs = () => {
    const logText = filteredLogs
      .map((log) => {
        const timestamp = format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss');
        const details = log.details ? `\n  Details: ${log.details}` : '';
        return `[${timestamp}] [${log.level.toUpperCase()}] ${log.message}${details}`;
      })
      .join('\n');

    const blob = new Blob([logText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `publish-logs-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const logCounts = useMemo(() => {
    return logs.reduce((acc, log) => {
      acc[log.level] = (acc[log.level] || 0) + 1;
      return acc;
    }, {} as Record<LogLevel, number>);
  }, [logs]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-foreground">{title}</h4>
        <div className="flex items-center gap-2">
          {(activeFilters.length > 0 || searchQuery) && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 px-2 text-muted-foreground">
              <X className="w-3 h-3 mr-1" />
              Clear
            </Button>
          )}
          {jobId && PUBLISH_API_URL && (
            <Button variant="outline" size="sm" onClick={downloadCsvLogs} className="h-8">
              <Download className="w-3 h-3 mr-1" />
              CSV
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={exportLogs} className="h-8" disabled={filteredLogs.length === 0}>
            <Download className="w-3 h-3 mr-1" />
            Export
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-muted/50"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <div className="flex flex-wrap gap-2">
            {(Object.keys(levelConfig) as LogLevel[]).map((level) => {
              const config = levelConfig[level];
              const count = logCounts[level] || 0;
              const isActive = activeFilters.includes(level);
              
              return (
                <button
                  key={level}
                  onClick={() => toggleFilter(level)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  )}
                >
                  <config.icon className="w-3 h-3" />
                  <span className="capitalize">{level}</span>
                  <span className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px]",
                    isActive ? "bg-primary-foreground/20" : "bg-background"
                  )}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Info */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          Showing {filteredLogs.length} of {logs.length} entries
        </span>
        {activeFilters.length > 0 && (
          <div className="flex items-center gap-1">
            Filtering by:
            {activeFilters.map((level) => (
              <Badge key={level} variant={levelConfig[level].badge} className="text-[10px] px-1.5 py-0">
                {level}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Logs List */}
      <div className="max-h-80 overflow-y-auto space-y-1 rounded-lg border border-border bg-card p-3">
        {filteredLogs.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground">
            <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No logs match your filters</p>
          </div>
        ) : (
          filteredLogs.map((log, index) => {
            const config = levelConfig[log.level];
            const Icon = config.icon;
            
            return (
              <div 
                key={index} 
                className="flex items-start gap-2 text-sm py-2 px-2 rounded-md hover:bg-muted/50 transition-colors"
              >
                <Icon className={cn("w-4 h-4 shrink-0 mt-0.5", config.color)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-muted-foreground font-mono text-xs">
                      {format(new Date(log.timestamp), 'HH:mm:ss.SSS')}
                    </span>
                    <Badge variant={config.badge} className="text-[10px] px-1.5 py-0 uppercase">
                      {log.level}
                    </Badge>
                    <span className="text-foreground">{log.message}</span>
                  </div>
                  {log.details && (
                    <p className="text-xs text-muted-foreground mt-1 font-mono bg-muted/30 rounded px-2 py-1">
                      {log.details}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
