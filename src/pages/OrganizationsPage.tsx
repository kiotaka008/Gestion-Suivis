import { useMemo, useState } from 'react';
import {
  Plus,
  Building2,
  Search,
  MoreVertical,
  Eye,
  PauseCircle,
  PlayCircle,
  Trash2,
  TrendingUp,
  Users,
  Globe2,
} from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { Dropdown } from '../components/ui/Dropdown';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { StatCard } from '../components/dashboard/StatCard';
import { CreateOrganizationModal } from '../components/platform/CreateOrganizationModal';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { platformService, type CreateOrganizationPayload } from '../services/platformService';
import { messageErreur, useChargement } from '../hooks/useChargement';
import { formatMGA, PLAN_LABELS } from '../utils/currency';
import type { Organization, OrganizationStatus, PlanId } from '../types/models';

function statusLabel(status: OrganizationStatus) {
  switch (status) {
    case 'active':
      return 'Active';
    case 'trial':
      return 'Essai';
    default:
      return 'Suspendue';
  }
}

function statusVariant(status: OrganizationStatus) {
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

const AUCUNE: Organization[] = [];

function formatDate(value?: string | null) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function OrganizationsPage() {
  const { data, setData, error, setError, isLoading } = useChargement(platformService.organizations);
  const organizations = data ?? AUCUNE;
  const [isBusy, setIsBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [plan, setPlan] = useState('all');
  const [status, setStatus] = useState('all');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Organization | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Organization | null>(null);

  const filtered = useMemo(() => {
    let result = [...organizations];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (organization) =>
          organization.name.toLowerCase().includes(q) ||
          (organization.ownerEmail ?? '').toLowerCase().includes(q) ||
          organization.slug.toLowerCase().includes(q)
      );
    }
    if (plan !== 'all') result = result.filter((organization) => organization.plan === plan);
    if (status !== 'all') result = result.filter((organization) => organization.status === status);

    return result.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [organizations, search, plan, status]);

  const totals = useMemo(
    () => ({
      total: organizations.length,
      active: organizations.filter((organization) => organization.status === 'active').length,
      trial: organizations.filter((organization) => organization.status === 'trial').length,
      mrr: organizations.reduce((sum, organization) => sum + organization.mrr, 0),
    }),
    [organizations]
  );

  const handleCreate = async (payload: CreateOrganizationPayload) => {
    const creee = await platformService.createOrganization(payload);
    setData((avant) => [creee, ...(avant ?? [])]);
  };

  const modifier = async (
    organization: Organization,
    payload: { plan?: PlanId; status?: OrganizationStatus; seats?: number }
  ) => {
    setError(null);
    setIsBusy(true);
    try {
      const maj = await platformService.updateOrganization(organization.id, payload);
      setData((avant) => (avant ?? []).map((item) => (item.id === maj.id ? maj : item)));
      setSelected((ouverte) => (ouverte?.id === maj.id ? maj : ouverte));
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError(null);
    setIsBusy(true);
    try {
      await platformService.removeOrganization(deleteTarget.id);
      setData((avant) => (avant ?? []).filter((item) => item.id !== deleteTarget.id));
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsBusy(false);
      setDeleteTarget(null);
    }
  };

  if (isLoading) {
    return (
      <Container className="flex justify-center py-16">
        <Spinner size="lg" />
      </Container>
    );
  }

  return (
    <Container className="py-6">
      <PageHeader
        title="Organisations"
        description="Gérez les entreprises clientes, leurs plans et leurs accès."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
            Nouvelle organisation
          </Button>
        }
      />

      {error && (
        <Alert variant="danger" className="mt-6">
          {error}
        </Alert>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Organisations"
          value={totals.total}
          icon={<Building2 className="h-6 w-6" />}
        />
        <StatCard
          label="Actives"
          value={totals.active}
          icon={<PlayCircle className="h-6 w-6" />}
          variant="success"
        />
        <StatCard
          label="En essai"
          value={totals.trial}
          icon={<Users className="h-6 w-6" />}
          variant="warning"
        />
        <StatCard
          label="MRR total"
          value={formatCurrency(totals.mrr)}
          icon={<TrendingUp className="h-6 w-6" />}
          variant="success"
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une organisation..."
            className="h-10 w-full rounded-md border border-border bg-surface pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <select
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Filtrer par plan"
          >
            <option value="all">Tous les plans</option>
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="enterprise">Enterprise</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Filtrer par statut"
          >
            <option value="all">Tous les statuts</option>
            <option value="active">Actives</option>
            <option value="trial">En essai</option>
            <option value="suspended">Suspendues</option>
          </select>
        </div>
      </div>

      <div className="mt-6">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Building2 className="h-6 w-6" />}
            title="Aucune organisation trouvée"
            description="Ajustez vos filtres ou créez une nouvelle organisation cliente."
            action={
              <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setIsCreateOpen(true)}>
                Créer une organisation
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border bg-surface">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeader>Organisation</TableHeader>
                  <TableHeader>Plan</TableHeader>
                  <TableHeader>Statut</TableHeader>
                  <TableHeader>Sièges</TableHeader>
                  <TableHeader>MRR</TableHeader>
                  <TableHeader>Renouvellement</TableHeader>
                  <TableHeader className="text-right">Actions</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((organization) => (
                  <TableRow key={organization.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                          {organization.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">{organization.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {organization.ownerEmail}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={organization.plan === 'enterprise' ? 'default' : 'muted'}>
                        {PLAN_LABELS[organization.plan]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(organization.status)}>
                        {statusLabel(organization.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="w-40">
                      <div className="flex items-center gap-2">
                        <ProgressBar
                          value={(organization.seatsUsed / organization.seats) * 100}
                          variant={
                            organization.seatsUsed / organization.seats > 0.9 ? 'danger' : 'default'
                          }
                        />
                        <span className="w-12 shrink-0 text-right text-xs text-muted-foreground">
                          {organization.seatsUsed}/{organization.seats}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-medium">
                      {formatCurrency(organization.mrr)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(organization.renewalDate)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Dropdown
                        trigger={
                          <button
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                            aria-label={`Actions pour ${organization.name}`}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'Voir les détails',
                            icon: <Eye className="h-4 w-4" />,
                            onClick: () => setSelected(organization),
                          },
                          ...(organization.requestedPlan
                            ? [
                                {
                                  label: `Valider le plan ${PLAN_LABELS[organization.requestedPlan]}`,
                                  icon: <TrendingUp className="h-4 w-4" />,
                                  onClick: () =>
                                    void modifier(organization, { plan: organization.requestedPlan ?? undefined }),
                                },
                              ]
                            : []),
                          ...(organization.status === 'trial'
                            ? [
                                {
                                  label: "Activer l'abonnement",
                                  icon: <PlayCircle className="h-4 w-4" />,
                                  onClick: () => void modifier(organization, { status: 'active' as const }),
                                },
                              ]
                            : []),
                          {
                            label:
                              organization.status === 'suspended' ? 'Réactiver' : 'Suspendre',
                            icon:
                              organization.status === 'suspended' ? (
                                <PlayCircle className="h-4 w-4" />
                              ) : (
                                <PauseCircle className="h-4 w-4" />
                              ),
                            onClick: () =>
                              void modifier(organization, {
                                status: organization.status === 'suspended' ? 'active' : 'suspended',
                              }),
                          },
                          {
                            label: 'Supprimer',
                            icon: <Trash2 className="h-4 w-4" />,
                            variant: 'danger',
                            onClick: () => setDeleteTarget(organization),
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <CreateOrganizationModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreate}
      />

      <Modal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name}
        description="Détails de l'organisation cliente."
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setSelected(null)}>
            Fermer
          </Button>
        }
      >
        {selected && (
          <div className="space-y-5">
            {error && <Alert variant="danger">{error}</Alert>}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusVariant(selected.status)}>{statusLabel(selected.status)}</Badge>
              <Badge variant="muted">{PLAN_LABELS[selected.plan]}</Badge>
              <span className="text-xs text-muted-foreground">/{selected.slug}</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Plan"
                name="detailPlan"
                value={selected.plan}
                disabled={isBusy}
                onChange={(e) => void modifier(selected, { plan: e.target.value as PlanId })}
                options={(Object.keys(PLAN_LABELS) as PlanId[]).map((p) => ({ value: p, label: PLAN_LABELS[p] }))}
              />
              <Input
                key={`${selected.id}-${selected.seats}`}
                label="Sièges"
                name="detailSeats"
                type="number"
                min={1}
                defaultValue={selected.seats}
                disabled={isBusy}
                onBlur={(e) => {
                  const sieges = Math.floor(Number(e.target.value));
                  if (sieges >= 1 && sieges !== selected.seats) void modifier(selected, { seats: sieges });
                }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Administrateur</p>
                <p className="mt-1 text-sm font-medium text-foreground">{selected.ownerName ?? '—'}</p>
                <p className="text-xs text-muted-foreground">{selected.ownerEmail}</p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Pays</p>
                <p className="mt-1 flex items-center gap-2 text-sm font-medium text-foreground">
                  <Globe2 className="h-4 w-4 text-muted-foreground" />
                  {selected.country ?? '—'}
                </p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Sièges utilisés</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {selected.seatsUsed} / {selected.seats}
                </p>
                <ProgressBar
                  value={(selected.seatsUsed / selected.seats) * 100}
                  className="mt-2"
                />
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">MRR</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {formatCurrency(selected.mrr)}
                </p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Créée le</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {formatDate(selected.createdAt)}
                </p>
              </div>
              <div className="rounded-lg border border-border p-4">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Renouvellement</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {formatDate(selected.renewalDate)}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Supprimer l'organisation ?"
        description={`L'organisation "${deleteTarget?.name}" et ses données seront définitivement supprimées.`}
        confirmLabel="Supprimer"
        isLoading={isBusy}
      />
    </Container>
  );
}
