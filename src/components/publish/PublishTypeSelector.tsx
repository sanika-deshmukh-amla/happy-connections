import { PublishType } from '@/types/publish';
import { cn } from '@/lib/utils';
import { Package, Store, FileText } from 'lucide-react';

interface PublishTypeSelectorProps {
  selected: PublishType;
  onSelect: (type: PublishType) => void;
  disabled?: boolean;
}

const publishTypes = [
  {
    id: 'catalog' as PublishType,
    name: 'Catalog Publish',
    description: 'Sync product catalog and trigger Elasticsearch indexing',
    icon: Package,
  },
  {
    id: 'store' as PublishType,
    name: 'Store Publish',
    description: 'Execute store workflow with configurations and themes',
    icon: Store,
  },
  {
    id: 'cms' as PublishType,
    name: 'CMS Publish',
    description: 'Publish content management system for selected portal',
    icon: FileText,
  },
];

export function PublishTypeSelector({ selected, onSelect, disabled }: PublishTypeSelectorProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {publishTypes.map((type) => {
        const Icon = type.icon;
        const isSelected = selected === type.id;
        
        return (
          <button
            key={type.id}
            onClick={() => onSelect(type.id)}
            disabled={disabled}
            className={cn(
              "relative p-5 rounded-xl border-2 text-left transition-all duration-200",
              "hover:border-primary/50 hover:bg-accent/50",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              isSelected 
                ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" 
                : "border-border bg-card"
            )}
          >
            {isSelected && (
              <div className="absolute top-3 right-3 w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
            )}
            <div className={cn(
              "inline-flex p-2.5 rounded-lg mb-3 transition-colors",
              isSelected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
            )}>
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-foreground mb-1">{type.name}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{type.description}</p>
          </button>
        );
      })}
    </div>
  );
}
