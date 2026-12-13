import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FolderKanban } from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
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
import { ProjectsFilters, type ViewMode } from '../components/projects/ProjectsFilters';
import { ProjectCard } from '../components/projects/ProjectCard';
import { CreateProjectModal } from '../components/projects/CreateProjectModal';
import { SkeletonTable } from '../components/ui/SkeletonTable';
import { useAuth } from '../hooks/useAuth';
import { projectService } from '../services/projectService';
import type { Project, ProjectStatus, Priority } from '../types/models';

function getStatusVariant(status: ProjectStatus) {
  switch (status) {
    case 'completed': return 'success' as const;
    case 'active': return 'info' as const;
    case 'on_hold': return 'warning' as const;
    default: return 'muted' as const;
  }
}

function getStatusLabel(status: ProjectStatus) {
  switch (status) {
    case 'completed': return 'Terminé';
    case 'active': return 'En cours';
    case 'on_hold': return 'En attente';
    default: return 'Archivé';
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

export function ProjectsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMember = user?.role === 'member';
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [sort, setSort] = useState('recent');
  const [view, setView] = useState<ViewMode>('table');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Chargement réel depuis l'API
  useEffect(() => {
    let actif = true;
    projectService.listAll()
      .then((data) => {
        if (actif) {
          const visibleProjects = isMember
            ? data.filter((p) => p.ownerId === user?.id || p.memberIds?.includes(user?.id ?? ''))
            : data;
          setProjects(visibleProjects);
        }
      })
      .catch((err) => console.error("Erreur chargement projets", err))
      .finally(() => { if (actif) setIsLoading(false); });
      
    return () => { actif = false; };
  }, [isMember, user?.id]);

  const filtered = useMemo(() => {
    let result = [...projects];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q));
    }
    if (status !== 'all') result = result.filter((p) => p.status === status);
    if (priority !== 'all') result = result.filter((p) => p.priority === priority);
    
    switch (sort) {
      case 'oldest': result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()); break;
      case 'name': result.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'progress': result.sort((a, b) => b.progress - a.progress); break;
      case 'dueDate': result.sort((a, b) => {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        }); break;
      default: result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return result;
  }, [projects, search, status, priority, sort]);

  const handleCreate = async (data: Partial<Project>) => {
    try {
      const newProject = await projectService.create(data);
      setProjects((prev) => [newProject, ...prev]);
      setIsCreateOpen(false);
    } catch (error) {
      console.error("Erreur création projet", error);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      // Appel direct à l'API pour éviter les erreurs de méthode manquante
      const response = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) throw new Error("Erreur lors de la suppression");

      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    } catch (error) {
      console.error("Erreur suppression projet", error);
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <Container className="py-6">
      <PageHeader
        title={isMember ? 'Mes projets' : 'Projets'}
        description={isMember ? 'Les projets auxquels vous participez.' : 'Gérez tous vos projets en un seul endroit.'}
        actions={
          isMember ? undefined : (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
              Nouveau projet
            </Button>
          )
        }
      />

      <div className="mt-6">
        <ProjectsFilters
          search={search} onSearchChange={setSearch}
          status={status} onStatusChange={setStatus}
          priority={priority} onPriorityChange={setPriority}
          sort={sort} onSortChange={setSort}
          view={view} onViewChange={setView}
        />
      </div>

      <div className="mt-6">
        {isLoading ? (
          <SkeletonTable rows={6} cols={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-6 w-6" />}
            title="Aucun projet trouvé"
            description={isMember ? "Vous n'êtes encore rattaché à aucun projet." : 'Ajustez vos filtres ou créez un nouveau projet.'}
            action={
              isMember ? undefined : (
                <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
                  Créer un projet
                </Button>
              )
            }
          />
        ) : view === 'table' ? (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Projet</TableHeader>
                  <TableHeader>Responsable</TableHeader>
                  <TableHeader>Progression</TableHeader>
                  <TableHeader>Statut</TableHeader>
                  <TableHeader>Priorité</TableHeader>
                  <TableHeader>Échéance</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((project) => (
                  <TableRow key={project.id} className="cursor-pointer" onClick={() => navigate(`/projects/${project.id}`)}>
                    <TableCell>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">{project.name}</p>
                        {project.description && <p className="truncate text-xs text-muted-foreground">{project.description}</p>}
                      </div>
                    </TableCell>
                    <TableCell>
                      {project.owner && (
                        <div className="flex items-center gap-2">
                          <Avatar name={project.owner.name} size="sm" />
                          <span className="text-sm">{project.owner.name}</span>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="w-48">
                      <div className="flex items-center gap-2">
                        <ProgressBar value={project.progress} className="min-w-[4rem]" variant={project.progress === 100 ? 'success' : project.progress < 40 ? 'danger' : 'default'} />
                        <span className="w-10 shrink-0 text-xs text-muted-foreground">{project.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell><Badge variant={getStatusVariant(project.status)}>{getStatusLabel(project.status)}</Badge></TableCell>
                    <TableCell><Badge variant="muted">{getPriorityLabel(project.priority)}</Badge></TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {project.dueDate ? new Date(project.dueDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((project) => (
              <ProjectCard key={project.id} project={project} onView={(p) => navigate(`/projects/${p.id}`)} onDelete={isMember ? undefined : (p) => setDeleteTarget(p)} />
            ))}
          </div>
        )}
      </div>

      <CreateProjectModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onCreate={handleCreate} />
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Supprimer le projet ?"
        description={`Le projet "${deleteTarget?.name}" sera définitivement supprimé.`}
        confirmLabel="Supprimer"
        isLoading={isDeleting}
      />
    </Container>
  );
}