import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import {
  FolderKanban,
  Clock,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  ArrowRight,
} from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/dashboard/StatCard';
import { ProjectsChart } from '../components/dashboard/ProjectsChart';
import { StatusDoughnut } from '../components/dashboard/StatusDoughnut';
import { TasksBarChart } from '../components/dashboard/TasksBarChart';
import { RecentActivities } from '../components/dashboard/RecentActivities';
import { UpcomingDeadlines } from '../components/dashboard/UpcomingDeadlines';
import { ProjectsTable } from '../components/dashboard/ProjectsTable';
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton';
import { MemberDashboardPage } from './MemberDashboardPage';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import { getOrganizationById } from '../mocks/organizations';

const PLAN_LABELS: Record<string, string> = {
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

export function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.name?.split(' ')[0] ?? 'vous';
  const organization = getOrganizationById(user?.organizationId);

  const [isLoading, setIsLoading] = useState(true);

  // Simulation du chargement initial (à remplacer par l'appel API)
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000); // 1 seconde de délai

    return () => clearTimeout(timer);
  }, []);

  if (user?.role === 'super_admin') {
    return <Navigate to={ROUTES.PLATFORM} replace />;
  }

  if (user?.role === 'member') {
    return <MemberDashboardPage />;
  }

  return (
    <Container className="py-6">
      <PageHeader
        title={`Bonjour, ${firstName}`}
        description="Voici un aperçu de l'avancement de vos projets."
      />

      {user?.role === 'admin' && (
        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-white p-4 dark:border-indigo-500/20 dark:from-indigo-500/10 dark:via-slate-900 dark:to-slate-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-foreground">
                  Abonnement {PLAN_LABELS[user.plan ?? ''] ?? 'Pro'}
                </p>
                <Badge variant="success">Actif</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {organization
                  ? `${organization.seatsUsed}/${organization.seats} sièges utilisés · Renouvellement le ${new Date(organization.renewalDate).toLocaleDateString('fr-FR')}`
                  : 'Gérez votre abonnement et vos sièges.'}
              </p>
            </div>
          </div>
          <Link
            to={ROUTES.BILLING}
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
          >
            Gérer mon abonnement <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {isLoading ? (
        <div className="mt-6">
          <DashboardSkeleton />
        </div>
      ) : (
        <>
          {/* Cartes de statistiques */}
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total projets"
              value={15}
              icon={<FolderKanban className="h-6 w-6" />}
              trend={{ value: 12, isPositive: true }}
            />
            <StatCard
              label="Projets en cours"
              value={8}
              icon={<Clock className="h-6 w-6" />}
              variant="success"
              trend={{ value: 5, isPositive: true }}
            />
            <StatCard
              label="Projets terminés"
              value={5}
              icon={<CheckCircle2 className="h-6 w-6" />}
              variant="success"
            />
            <StatCard
              label="Projets en retard"
              value={2}
              icon={<AlertTriangle className="h-6 w-6" />}
              variant="danger"
              trend={{ value: 3, isPositive: false }}
            />
          </div>

          {/* Graphiques : Line + Doughnut */}
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ProjectsChart />
            </div>
            <StatusDoughnut />
          </div>

          {/* Graphique Bar */}
          <div className="mt-6">
            <TasksBarChart />
          </div>

          {/* Listes : Activités + Échéances */}
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <RecentActivities />
            <UpcomingDeadlines />
          </div>

          {/* Tableau des projets */}
          <div className="mt-6">
            <ProjectsTable />
          </div>
        </>
      )}
    </Container>
  );
}