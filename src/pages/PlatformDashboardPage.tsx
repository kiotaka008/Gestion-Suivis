import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import {
  Building2,
  Users,
  TrendingUp,
  Clock,
  AlertTriangle,
  Info,
  XCircle,
  ArrowUpRight,
  Activity,
} from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/dashboard/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { useTheme } from '../hooks/useTheme';
import { getChartColors } from '../utils/chartSetup';
import { ROUTES } from '../constants/routes';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { platformService } from '../services/platformService';
import { useChargement } from '../hooks/useChargement';
import { formatMGA, formatMGAShort, PLAN_LABELS } from '../utils/currency';
import type { OrganizationStatus } from '../types/models';

function organizationStatusLabel(status: OrganizationStatus) {
  switch (status) {
    case 'active':
      return 'Active';
    case 'trial':
      return 'Essai';
    default:
      return 'Suspendue';
  }
}

function organizationStatusVariant(status: OrganizationStatus) {
  switch (status) {
    case 'active':
      return 'success' as const;
    case 'trial':
      return 'info' as const;
    default:
      return 'danger' as const;
  }
}

function formatCurrency(value: number) {
  return formatMGA(value);
}

export function PlatformDashboardPage() {
  const { theme } = useTheme();
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const colors = useMemo(() => getChartColors(isDark), [isDark]);

  const { data: stats, error, isLoading } = useChargement(platformService.stats);

  if (isLoading) {
    return (
      <Container className="flex justify-center py-16">
        <Spinner size="lg" />
      </Container>
    );
  }
  if (!stats) {
    return (
      <Container className="py-6">
        <Alert variant="danger">{error ?? 'Chargement impossible.'}</Alert>
      </Container>
    );
  }

  const revenueData = {
    labels: stats.revenue.labels,
    datasets: [
      {
        label: 'Facturé',
        data: stats.revenue.data,
        borderColor: colors.primary,
        backgroundColor: `${colors.primary}20`,
        tension: 0.4,
        fill: true,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: colors.primary,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
      },
    ],
  };

  const revenueOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#1e293b' : '#ffffff',
        titleColor: colors.textStrong,
        bodyColor: colors.text,
        borderColor: colors.grid,
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (context: { parsed: { y: number | null } }) => formatMGA(context.parsed.y ?? 0),
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: colors.text, font: { size: 12 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: colors.grid },
        ticks: {
          color: colors.text,
          font: { size: 12 },
          callback: (value: number | string) => formatMGAShort(Number(value)),
        },
      },
    },
  };

  return (
    <Container className="py-6">
      <PageHeader
        title="Vue d'ensemble de la plateforme"
        description="Pilotez la croissance, les abonnements et la santé d'ALTIORA-PREST."
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Organisations"
          value={stats.organizations}
          icon={<Building2 className="h-6 w-6" />}
        />
        <StatCard
          label="Revenu récurrent (MRR)"
          value={formatCurrency(stats.mrr)}
          icon={<TrendingUp className="h-6 w-6" />}
          variant="success"
        />
        <StatCard
          label="Utilisateurs actifs"
          value={stats.activeUsers.toLocaleString('fr-FR')}
          icon={<Users className="h-6 w-6" />}
        />
        <StatCard
          label="À encaisser"
          value={formatCurrency(stats.pendingAmount)}
          icon={<Clock className="h-6 w-6" />}
          variant="warning"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Montant facturé</CardTitle>
            <CardDescription>12 derniers mois</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <Line data={revenueData} options={revenueOptions} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Répartition des plans</CardTitle>
            <CardDescription>Par nombre d'organisations</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {stats.planDistribution.map((plan) => (
              <div key={plan.id}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">{PLAN_LABELS[plan.id]}</span>
                  <span className="text-muted-foreground">
                    {plan.organizations} org. · {formatCurrency(plan.mrr)}
                  </span>
                </div>
                <div className="mt-2">
                  <ProgressBar
                    value={plan.share}
                    variant={
                      plan.id === 'enterprise'
                        ? 'success'
                        : plan.id === 'pro'
                        ? 'default'
                        : 'warning'
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{plan.share}% du MRR</p>
              </div>
            ))}

            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Essais en cours</span>
                <span className="font-semibold text-foreground">
                  {stats.trialOrganizations}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Organisations suspendues</span>
                <span className="font-semibold text-danger">{stats.suspendedOrganizations}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Dernières organisations</CardTitle>
              <CardDescription>Les comptes les plus récemment créés.</CardDescription>
            </div>
            <Link
              to={ROUTES.PLATFORM_ORGANIZATIONS}
              className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              Tout voir <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            <div className="overflow-x-auto">
              <Table className="border-0">
                <TableHead>
                  <TableRow>
                    <TableHeader>Organisation</TableHeader>
                    <TableHeader>Plan</TableHeader>
                    <TableHeader>Statut</TableHeader>
                    <TableHeader>MRR</TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {stats.recentOrganizations.map((organization) => (
                    <TableRow key={organization.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                            {organization.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">
                              {organization.name}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {organization.ownerEmail}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="muted">{PLAN_LABELS[organization.plan]}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={organizationStatusVariant(organization.status)}>
                          {organizationStatusLabel(organization.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {formatCurrency(organization.mrr)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alertes</CardTitle>
            <CardDescription>Points à traiter aujourd'hui.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.alerts.length === 0 && (
              <p className="text-sm text-muted-foreground">Aucune alerte.</p>
            )}
            {stats.alerts.map((alert) => {
              const Icon =
                alert.type === 'danger'
                  ? XCircle
                  : alert.type === 'warning'
                  ? AlertTriangle
                  : Info;
              return (
                <div
                  key={alert.id}
                  className="flex gap-3 rounded-lg border border-border p-3"
                >
                  <Icon
                    className={
                      alert.type === 'danger'
                        ? 'mt-0.5 h-4 w-4 shrink-0 text-danger'
                        : alert.type === 'warning'
                        ? 'mt-0.5 h-4 w-4 shrink-0 text-warning'
                        : 'mt-0.5 h-4 w-4 shrink-0 text-info'
                    }
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{alert.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{alert.description}</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader>
            <CardTitle>Activité récente</CardTitle>
            <CardDescription>Les derniers événements de la plateforme.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats.activity.map((activity) => (
              <div key={activity.id} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Activity className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{activity.title}</p>
                  <p className="text-xs text-muted-foreground">{activity.description}</p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">{activity.at ? new Date(activity.at).toLocaleDateString('fr-FR') : ''}</span>
              </div>
            ))}
          </CardContent>
        </Card>

      </div>
    </Container>
  );
}
