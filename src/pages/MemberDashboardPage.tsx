import { useMemo } from 'react';
import {
  FolderKanban,
  ListChecks,
  Clock,
  CheckCircle2,
  CalendarDays,
  Users,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/dashboard/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import type { ActivityStatus, Priority, ProjectStatus } from '../types/models';
import { mockProjects } from '../mocks/projects';
import { mockActivities } from '../mocks/activities';
import { mockUsers } from '../mocks/users';

function projectStatusLabel(status: ProjectStatus) {
  switch (status) {
    case 'completed':
      return 'Terminé';
    case 'active':
      return 'En cours';
    case 'on_hold':
      return 'En attente';
    default:
      return 'Archivé';
  }
}

function projectStatusVariant(status: ProjectStatus) {
  switch (status) {
    case 'completed':
      return 'success' as const;
    case 'active':
      return 'info' as const;
    case 'on_hold':
      return 'warning' as const;
    default:
      return 'muted' as const;
  }
}

function activityStatusLabel(status: ActivityStatus) {
  switch (status) {
    case 'done':
      return 'Terminée';
    case 'in_progress':
      return 'En cours';
    case 'blocked':
      return 'Bloquée';
    default:
      return 'À faire';
  }
}

function activityStatusVariant(status: ActivityStatus) {
  switch (status) {
    case 'done':
      return 'success' as const;
    case 'in_progress':
      return 'info' as const;
    case 'blocked':
      return 'danger' as const;
    default:
      return 'muted' as const;
  }
}

function priorityLabel(priority: Priority) {
  switch (priority) {
    case 'urgent':
      return 'Urgent';
    case 'high':
      return 'Haute';
    case 'medium':
      return 'Moyenne';
    default:
      return 'Basse';
  }
}

function formatDate(date?: string) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function MemberDashboardPage() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] ?? 'vous';

  const myProjects = useMemo(
    () =>
      mockProjects.filter(
        (project) => project.ownerId === user?.id || project.memberIds.includes(user?.id ?? '')
      ),
    [user?.id]
  );

  const myProjectIds = useMemo(() => new Set(myProjects.map((project) => project.id)), [myProjects]);

  const myActivities = useMemo(
    () => mockActivities.filter((activity) => myProjectIds.has(activity.projectId)),
    [myProjectIds]
  );

  const todoCount = myActivities.filter(
    (activity) => activity.status === 'todo' || activity.status === 'blocked'
  ).length;
  const inProgressCount = myActivities.filter((activity) => activity.status === 'in_progress').length;
  const doneCount = myActivities.filter((activity) => activity.status === 'done').length;

  const teammates = useMemo(() => {
    const memberIds = new Set(myProjects.flatMap((project) => project.memberIds));
    return mockUsers.filter((member) => memberIds.has(member.id));
  }, [myProjects]);

  const upcoming = useMemo(
    () =>
      [...myActivities]
        .filter((activity) => activity.dueDate && activity.status !== 'done')
        .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
        .slice(0, 4),
    [myActivities]
  );

  return (
    <Container className="py-6">
      <PageHeader
        title={`Bonjour, ${firstName}`}
        description="Voici votre espace de travail : vos projets, vos tâches et vos prochaines échéances."
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Mes projets"
          value={myProjects.length}
          icon={<FolderKanban className="h-6 w-6" />}
        />
        <StatCard
          label="À traiter"
          value={todoCount}
          icon={<ListChecks className="h-6 w-6" />}
          variant="warning"
        />
        <StatCard
          label="En cours"
          value={inProgressCount}
          icon={<Clock className="h-6 w-6" />}
        />
        <StatCard
          label="Terminées"
          value={doneCount}
          icon={<CheckCircle2 className="h-6 w-6" />}
          variant="success"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Mes projets</CardTitle>
              <CardDescription>Les projets auxquels vous participez.</CardDescription>
            </div>
            <Link
              to={ROUTES.PROJECTS}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Tout voir <ArrowRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {myProjects.length === 0 ? (
              <EmptyState
                icon={<FolderKanban className="h-6 w-6" />}
                title="Aucun projet pour le moment"
                description="Vos projets apparaîtront ici dès qu’un responsable vous ajoutera à une équipe."
              />
            ) : (
              myProjects.map((project) => (
                <div
                  key={project.id}
                  className="rounded-lg border border-border p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{project.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {project.description ?? 'Pas de description'}
                      </p>
                    </div>
                    <Badge variant={projectStatusVariant(project.status)}>
                      {projectStatusLabel(project.status)}
                    </Badge>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <ProgressBar value={project.progress} />
                    <span className="w-10 shrink-0 text-right text-xs text-muted-foreground">
                      {project.progress}%
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    Échéance : {formatDate(project.dueDate)}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mes tâches</CardTitle>
            <CardDescription>Les actions qui vous concernent.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {myActivities.length === 0 ? (
              <EmptyState
                icon={<ListChecks className="h-6 w-6" />}
                title="Aucune tâche"
                description="Vos tâches assignées apparaîtront ici."
              />
            ) : (
              myActivities.slice(0, 5).map((activity) => (
                <div key={activity.id} className="rounded-lg border border-border p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{activity.title}</p>
                    <Badge variant={activityStatusVariant(activity.status)}>
                      {activityStatusLabel(activity.status)}
                    </Badge>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{priorityLabel(activity.priority)}</span>
                    <span>{formatDate(activity.dueDate)}</span>
                  </div>
                </div>
              ))
            )}
            <Link
              to={ROUTES.ACTIVITIES}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Voir mes tâches <ArrowRight className="h-4 w-4" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Prochaines échéances</CardTitle>
            <CardDescription>Les tâches à ne pas manquer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune échéance à venir.</p>
            ) : (
              upcoming.map((activity) => (
                <div key={activity.id} className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <CalendarDays className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(activity.dueDate)}</p>
                  </div>
                  <Badge variant="muted">{priorityLabel(activity.priority)}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Mon équipe</CardTitle>
            <CardDescription>Les personnes avec qui vous collaborez.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {teammates.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun coéquipier pour le moment.</p>
            ) : (
              teammates.map((member) => (
                <div key={member.id} className="flex items-center gap-3">
                  <Avatar name={member.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{member.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                  </div>
                  {member.id === user?.id && <Badge variant="info">Vous</Badge>}
                </div>
              ))
            )}
            <div className="flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
              <Users className="h-4 w-4" />
              {teammates.length} collaborateur(s) dans vos projets
            </div>
          </CardContent>
        </Card>
      </div>
    </Container>
  );
}
