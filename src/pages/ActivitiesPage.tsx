import { useMemo, useState, useEffect } from 'react';
import { Plus, ClipboardList } from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { ActivitiesFilters, type ViewMode } from '../components/activities/ActivitiesFilters';
import { CreateActivityModal } from '../components/activities/CreateActivityModal';
import { SkeletonTable } from '../components/ui/SkeletonTable';
import { useAuth } from '../hooks/useAuth';
import { activityService } from '../services/activityService';
import { projectService } from '../services/projectService';
import type { Activity, Priority, Project } from '../types/models';

function getPriorityVariant(priority: Priority) {
  switch (priority) {
    case 'urgent': return 'danger' as const;
    case 'high': return 'warning' as const;
    case 'medium': return 'info' as const;
    default: return 'muted' as const;
  }
}

function getPriorityLabel(priority: Priority) {
  switch (priority) {
    case 'urgent': return 'Urgent';
    case 'high': return 'Haute';
    case 'medium': return 'Moyenne';
    default: return 'Basse';
  }
}

export function ActivitiesPage() {
  const { user } = useAuth();
  const isMember = user?.role === 'member';
  
  const [activities, setActivities] = useState<Activity[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // États pour les filtres (maintenant alignés sur le composant ActivitiesFilters)
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [projectId, setProjectId] = useState('all');
  const [sort, setSort] = useState('recent');
  const [view, setView] = useState<ViewMode>('table');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Activity | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let actif = true;
    Promise.all([
      activityService.listAll(),
      projectService.listAll()
    ]).then(([activitiesData, projectsData]) => {
      if (actif) {
        setActivities(activitiesData);
        setProjects(projectsData);
      }
    }).catch((err) => console.error("Erreur chargement", err))
      .finally(() => { if (actif) setIsLoading(false); });
    return () => { actif = false; };
  }, []);

  const filtered = useMemo(() => {
    let result = [...activities];
    
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((a) => a.title.toLowerCase().includes(q));
    }
    if (status !== 'all') result = result.filter((a) => a.status === status);
    if (priority !== 'all') result = result.filter((a) => a.priority === priority);
    if (projectId !== 'all') result = result.filter((a) => a.projectId === projectId);
    
    switch (sort) {
      case 'oldest':
        result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'title':
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'progress':
        result.sort((a, b) => (b.progress || 0) - (a.progress || 0));
        break;
      case 'dueDate':
        result.sort((a, b) => {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        });
        break;
      default: // recent
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return result;
  }, [activities, search, status, priority, projectId, sort]);

  const handleCreate = async (data: Partial<Activity>) => {
    try {
      const newActivity = await activityService.create(data);
      setActivities((prev) => [newActivity, ...prev]);
      setIsCreateOpen(false);
    } catch (error) {
      console.error("Erreur création activité", error);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/activities/${deleteTarget.id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error("Erreur lors de la suppression");
      setActivities((prev) => prev.filter((a) => a.id !== deleteTarget.id));
    } catch (error) {
      console.error("Erreur suppression activité", error);
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <Container className="py-6">
      <PageHeader
        title="Activités"
        description="Suivez les tâches et activités de vos projets."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
            Nouvelle activité
          </Button>
        }
      />

      <div className="mt-6">
        <ActivitiesFilters
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={setStatus}
          priority={priority}
          onPriorityChange={setPriority}
          projectId={projectId}
          onProjectChange={setProjectId}
          sort={sort}
          onSortChange={setSort}
          view={view}
          onViewChange={setView}
          projects={projects}
        />
      </div>

      <div className="mt-6">
        {isLoading ? (
          <SkeletonTable rows={6} cols={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" />}
            title="Aucune activité trouvée"
            description="Ajustez vos filtres ou créez une nouvelle activité."
            action={
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
                Créer une activité
              </Button>
            }
          />
        ) : view === 'table' ? (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Titre</TableHeader>
                  <TableHeader>Projet</TableHeader>
                  <TableHeader>Statut</TableHeader>
                  <TableHeader>Priorité</TableHeader>
                  <TableHeader>Échéance</TableHeader>
                  <TableHeader>Actions</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((activity) => (
                  <TableRow key={activity.id}>
                    <TableCell><p className="font-medium text-foreground">{activity.title}</p></TableCell>
                    <TableCell>{projects.find(p => p.id === activity.projectId)?.name || '—'}</TableCell>
                    <TableCell><Badge variant="info">{activity.status}</Badge></TableCell>
                    <TableCell>
                      <Badge variant={getPriorityVariant(activity.priority)}>
                        {getPriorityLabel(activity.priority)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {activity.dueDate ? new Date(activity.dueDate).toLocaleDateString('fr-FR') : '—'}
                    </TableCell>
                    <TableCell>
                      {!isMember && (
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(activity)}>
                          Supprimer
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Vue cartes simplifiée */}
            {filtered.map((activity) => (
              <div key={activity.id} className="rounded-lg border border-border bg-surface p-4">
                <h3 className="font-medium">{activity.title}</h3>
                <p className="text-sm text-muted-foreground">{activity.status}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <CreateActivityModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreate}
        projects={projects}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Supprimer l'activité ?"
        description={`L'activité "${deleteTarget?.title}" sera définitivement supprimée.`}
        confirmLabel="Supprimer"
        isLoading={isDeleting}
      />
    </Container>
  );
}