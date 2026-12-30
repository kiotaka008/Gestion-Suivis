import { Search, SlidersHorizontal, LayoutGrid, List } from 'lucide-react';
import { Select } from '../ui/Select';
import { cn } from '../../utils/cn';
import type { Project } from '../../types/models';

export type ViewMode = 'table' | 'cards';

export interface ActivitiesFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: string;
  onStatusChange: (value: string) => void;
  priority: string;
  onPriorityChange: (value: string) => void;
  projectId: string;
  onProjectChange: (value: string) => void;
  sort: string;
  onSortChange: (value: string) => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  projects: Project[];
}

export function ActivitiesFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  priority,
  onPriorityChange,
  projectId,
  onProjectChange,
  sort,
  onSortChange,
  view,
  onViewChange,
  projects,
}: ActivitiesFiltersProps) {
  const projectOptions = [
    { value: 'all', label: 'Tous les projets' },
    ...projects.map((p) => ({ value: p.id, label: p.name })),
  ];

  return (
    <div className="space-y-3">
      {/* Ligne 1 : Recherche + Filtres principaux */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        {/* Recherche */}
        <div className="relative flex-1 md:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher une activité..."
            className="h-10 w-full rounded-md border border-border bg-surface pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Filtres alignés à droite */}
        <div className="flex flex-wrap items-center gap-2 md:ml-auto">
          <div className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filtres</span>
          </div>

          <Select
            value={projectId}
            onChange={(e) => onProjectChange(e.target.value)}
            options={projectOptions}
            wrapperClassName="w-auto"
            className="w-auto min-w-44"
          />

          <Select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            options={[
              { value: 'all', label: 'Tous les statuts' },
              { value: 'todo', label: 'À faire' },
              { value: 'in_progress', label: 'En cours' },
              { value: 'done', label: 'Terminés' },
              { value: 'blocked', label: 'Bloqués' },
            ]}
            wrapperClassName="w-auto"
            className="w-auto min-w-40"
          />

          <Select
            value={priority}
            onChange={(e) => onPriorityChange(e.target.value)}
            options={[
              { value: 'all', label: 'Toutes priorités' },
              { value: 'urgent', label: 'Urgent' },
              { value: 'high', label: 'Haute' },
              { value: 'medium', label: 'Moyenne' },
              { value: 'low', label: 'Basse' },
            ]}
            wrapperClassName="w-auto"
            className="w-auto min-w-40"
          />

          <Select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            options={[
              { value: 'recent', label: 'Plus récents' },
              { value: 'oldest', label: 'Plus anciens' },
              { value: 'title', label: 'Titre (A-Z)' },
              { value: 'progress', label: 'Progression' },
              { value: 'dueDate', label: 'Échéance' },
            ]}
            wrapperClassName="w-auto"
            className="w-auto min-w-40"
          />

          <div className="flex h-10 items-center rounded-md border border-border bg-surface p-0.5">
            <button
              onClick={() => onViewChange('table')}
              aria-label="Vue tableau"
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded transition-colors',
                view === 'table'
                  ? 'bg-accent text-brand-navy'
                  : 'text-muted-foreground hover:bg-muted'
              )}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => onViewChange('cards')}
              aria-label="Vue cartes"
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded transition-colors',
                view === 'cards'
                  ? 'bg-accent text-brand-navy'
                  : 'text-muted-foreground hover:bg-muted'
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}