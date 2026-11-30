import { useMemo, useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Download,
  Receipt,
  ShieldCheck,
  Users,
  CalendarClock,
  Sparkles,
} from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/dashboard/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { ProgressBar } from '../components/ui/ProgressBar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { useAuth } from '../hooks/useAuth';
import { getOrganizationById } from '../mocks/organizations';
import { platformInvoices } from '../mocks/platform';
import { mockProjects } from '../mocks/projects';
import { mockUsers } from '../mocks/users';
import { formatMGA, PLAN_LABELS, PLAN_PRICES_EUR } from '../utils/currency';
import type { InvoiceStatus, PlanId } from '../types/models';

const PLANS: { id: PlanId; description: string; features: string[] }[] = [
  {
    id: 'starter',
    description: 'Pour les petites équipes.',
    features: ['5 utilisateurs', '10 projets actifs', 'Rapports essentiels'],
  },
  {
    id: 'pro',
    description: 'Pour les équipes en croissance.',
    features: ['30 utilisateurs', 'Projets illimités', 'Rapports avancés', 'Assistant IA'],
  },
  {
    id: 'enterprise',
    description: 'Pour les organisations exigeantes.',
    features: ['Utilisateurs illimités', 'SSO & sécurité avancée', 'SLA 99,9%', 'Support dédié'],
  },
];

function invoiceStatusLabel(status: InvoiceStatus) {
  switch (status) {
    case 'paid':
      return 'Payée';
    case 'pending':
      return 'En attente';
    default:
      return 'Échouée';
  }
}

function invoiceStatusVariant(status: InvoiceStatus) {
  switch (status) {
    case 'paid':
      return 'success' as const;
    case 'pending':
      return 'warning' as const;
    default:
      return 'danger' as const;
  }
}

function formatDate(value?: string) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function BillingPage() {
  const { user } = useAuth();
  const organization = getOrganizationById(user?.organizationId);
  const currentPlan: PlanId = organization?.plan ?? user?.plan ?? 'pro';
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(currentPlan);
  const [changed, setChanged] = useState(false);

  const invoices = useMemo(
    () =>
      platformInvoices
        .filter((invoice) => invoice.organizationId === user?.organizationId)
        .sort((a, b) => new Date(b.issuedAt).getTime() - new Date(a.issuedAt).getTime()),
    [user?.organizationId]
  );

  const seatsUsed = organization?.seatsUsed ?? mockUsers.length;
  const seats = organization?.seats ?? 25;
  const usagePercent = Math.round((seatsUsed / seats) * 100);

  const handleChangePlan = () => {
    setChanged(true);
    setTimeout(() => setChanged(false), 4000);
  };

  return (
    <Container className="py-6">
      <PageHeader
        title="Abonnement & facturation"
        description="Gérez le plan de votre organisation, vos sièges et vos factures."
        actions={
          <Button variant="outline" leftIcon={<Download className="h-4 w-4" />}>
            Télécharger les factures
          </Button>
        }
      />

      {changed && (
        <Alert variant="success" className="mt-6">
          Votre demande de passage au plan {PLAN_LABELS[selectedPlan]} a été enregistrée.
          Un email de confirmation vous sera envoyé.
        </Alert>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Plan actuel"
          value={PLAN_LABELS[currentPlan]}
          icon={<CreditCard className="h-6 w-6" />}
          variant="success"
        />
        <StatCard
          label="Sièges utilisés"
          value={`${seatsUsed}/${seats}`}
          icon={<Users className="h-6 w-6" />}
        />
        <StatCard
          label="Prochaine facture"
          value={formatMGA(PLAN_PRICES_EUR[currentPlan])}
          icon={<Receipt className="h-6 w-6" />}
        />
        <StatCard
          label="Renouvellement"
          value={formatDate(organization?.renewalDate)}
          icon={<CalendarClock className="h-6 w-6" />}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Mon abonnement</CardTitle>
            <CardDescription>
              {organization?.name ?? user?.organizationName ?? 'Mon organisation'} ·{' '}
              {PLAN_LABELS[currentPlan]}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/30 bg-primary/5 p-4">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Plan {PLAN_LABELS[currentPlan]}
                </p>
                <p className="text-xs text-muted-foreground">
                  Facturation mensuelle · {formatMGA(PLAN_PRICES_EUR[currentPlan])} / mois
                </p>
              </div>
              <Badge variant="success" className="gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Actif
              </Badge>
            </div>

            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Utilisation des sièges</span>
                <span className="font-medium text-foreground">
                  {seatsUsed} sur {seats} sièges
                </span>
              </div>
              <ProgressBar
                value={usagePercent}
                variant={usagePercent > 90 ? 'danger' : 'default'}
                className="mt-2"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                {seats - seatsUsed} siège(s) disponible(s). Vous pouvez inviter de nouveaux
                collaborateurs depuis la page Équipe.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Projets actifs</p>
                <p className="mt-1 text-lg font-semibold text-foreground">
                  {mockProjects.filter((project) => project.status === 'active').length}
                </p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Membres</p>
                <p className="mt-1 text-lg font-semibold text-foreground">{seatsUsed}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Stockage</p>
                <p className="mt-1 text-lg font-semibold text-foreground">4,2 Go</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Moyen de paiement</CardTitle>
            <CardDescription>Carte utilisée pour le prélèvement.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl bg-gradient-to-br from-slate-900 to-slate-700 p-4 text-white shadow">
              <div className="flex items-center justify-between">
                <CreditCard className="h-6 w-6" />
                <span className="text-xs font-semibold uppercase tracking-wider">Visa</span>
              </div>
              <p className="mt-6 font-mono text-lg tracking-widest">•••• •••• •••• 4242</p>
              <div className="mt-4 flex items-center justify-between text-xs text-white/70">
                <span>Rickael Brayan</span>
                <span>12/28</span>
              </div>
            </div>
            <Button variant="outline" className="w-full">
              Mettre à jour la carte
            </Button>
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              Paiement sécurisé et chiffré. Aucune donnée bancaire n'est stockée sur nos serveurs.
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Changer de plan</h2>
            <p className="text-sm text-muted-foreground">
              Faites évoluer votre abonnement à tout moment.
            </p>
          </div>
          <Sparkles className="h-5 w-5 text-primary" />
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentPlan;
            const isSelected = plan.id === selectedPlan;
            return (
              <Card
                key={plan.id}
                className={
                  isSelected
                    ? 'border-primary/50 shadow-md'
                    : 'transition-shadow hover:shadow-sm'
                }
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{PLAN_LABELS[plan.id]}</CardTitle>
                    {isCurrent ? (
                      <Badge variant="success">Plan actuel</Badge>
                    ) : (
                      <Badge variant="muted">Disponible</Badge>
                    )}
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                  <p className="mt-2 text-2xl font-bold text-foreground">
                    {formatMGA(PLAN_PRICES_EUR[plan.id])}
                    <span className="text-sm font-normal text-muted-foreground"> / mois</span>
                  </p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant={isCurrent ? 'outline' : isSelected ? 'primary' : 'outline'}
                    className="w-full"
                    disabled={isCurrent}
                    onClick={() => setSelectedPlan(plan.id)}
                  >
                    {isCurrent ? 'Plan actuel' : isSelected ? 'Sélectionné' : 'Choisir ce plan'}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {selectedPlan !== currentPlan && (
          <div className="mt-4 flex justify-end">
            <Button onClick={handleChangePlan}>Confirmer le changement de plan</Button>
          </div>
        )}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Historique des factures</CardTitle>
          <CardDescription>Vos dernières factures d'abonnement.</CardDescription>
        </CardHeader>
        <CardContent className="p-0 pb-2">
          <div className="overflow-x-auto">
            <Table className="border-0">
              <TableHead>
                <TableRow>
                  <TableHeader>Facture</TableHeader>
                  <TableHeader>Période</TableHeader>
                  <TableHeader>Montant</TableHeader>
                  <TableHeader>Statut</TableHeader>
                  <TableHeader className="text-right">Téléchargement</TableHeader>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                      Aucune facture disponible pour le moment.
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-mono text-xs">{invoice.id}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(invoice.issuedAt)}
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {formatMGA(invoice.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={invoiceStatusVariant(invoice.status)}>
                          {invoiceStatusLabel(invoice.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          leftIcon={<Download className="h-4 w-4" />}
                        >
                          PDF
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </Container>
  );
}
