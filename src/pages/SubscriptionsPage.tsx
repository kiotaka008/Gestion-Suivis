import { useMemo, useState } from 'react';
import {
  CreditCard,
  TrendingUp,
  Receipt,
  CheckCircle2,
  Clock,
  XCircle,
  Download,
  Sparkles,
} from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/dashboard/StatCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { platformInvoices, platformStats, planDistribution } from '../mocks/platform';
import { mockOrganizations } from '../mocks/organizations';
import { formatMGA, PLAN_LABELS, PLAN_PRICES_EUR } from '../utils/currency';
import type { InvoiceStatus, PlanId } from '../types/models';

const PLANS: {
  id: PlanId;
  description: string;
  features: string[];
  popular?: boolean;
}[] = [
  {
    id: 'starter',
    description: 'Pour les petites équipes qui démarrent.',
    features: ['5 utilisateurs', '10 projets actifs', 'Rapports essentiels', 'Support email'],
  },
  {
    id: 'pro',
    description: 'Pour les équipes en croissance.',
    features: ['30 utilisateurs', 'Projets illimités', 'Rapports avancés', 'Assistant IA', 'Support prioritaire'],
    popular: true,
  },
  {
    id: 'enterprise',
    description: 'Pour les organisations exigeantes.',
    features: ['Utilisateurs illimités', 'SSO & sécurité avancée', 'SLA 99,9%', 'Account manager dédié'],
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

function invoiceStatusIcon(status: InvoiceStatus) {
  switch (status) {
    case 'paid':
      return <CheckCircle2 className="h-3.5 w-3.5" />;
    case 'pending':
      return <Clock className="h-3.5 w-3.5" />;
    default:
      return <XCircle className="h-3.5 w-3.5" />;
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function SubscriptionsPage() {
  const [status, setStatus] = useState('all');

  const invoices = useMemo(
    () =>
      platformInvoices.filter((invoice) => status === 'all' || invoice.status === status),
    [status]
  );

  const totalCollected = platformInvoices
    .filter((invoice) => invoice.status === 'paid')
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  const totalPending = platformInvoices
    .filter((invoice) => invoice.status !== 'paid')
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  const orgsByPlan = PLANS.reduce<Record<PlanId, number>>(
    (acc, plan) => ({
      ...acc,
      [plan.id]: mockOrganizations.filter((organization) => organization.plan === plan.id).length,
    }),
    { starter: 0, pro: 0, enterprise: 0 }
  );

  return (
    <Container className="py-6">
      <PageHeader
        title="Abonnements & facturation"
        description="Suivez les plans, les revenus et les factures de toutes les organisations."
        actions={
          <Button variant="outline" leftIcon={<Download className="h-4 w-4" />}>
            Exporter les revenus
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="MRR"
          value={formatMGA(platformStats.mrr)}
          icon={<TrendingUp className="h-6 w-6" />}
          variant="success"
          trend={{ value: platformStats.mrrTrend, isPositive: true }}
        />
        <StatCard
          label="ARR projeté"
          value={formatMGA(platformStats.mrr * 12)}
          icon={<CreditCard className="h-6 w-6" />}
        />
        <StatCard
          label="Encaissé ce mois"
          value={formatMGA(totalCollected)}
          icon={<CheckCircle2 className="h-6 w-6" />}
          variant="success"
        />
        <StatCard
          label="En attente"
          value={formatMGA(totalPending)}
          icon={<Clock className="h-6 w-6" />}
          variant="warning"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <Card
            key={plan.id}
            className={plan.popular ? 'relative border-primary/40 shadow-md' : 'relative'}
          >
            {plan.popular && (
              <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                <Sparkles className="h-3 w-3" /> Le plus populaire
              </span>
            )}
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{PLAN_LABELS[plan.id]}</CardTitle>
                <Badge variant="muted">{orgsByPlan[plan.id]} org.</Badge>
              </div>
              <CardDescription>{plan.description}</CardDescription>
              <p className="mt-2 text-3xl font-bold text-foreground">
                {formatMGA(PLAN_PRICES_EUR[plan.id])}
                <span className="text-sm font-normal text-muted-foreground"> / mois</span>
              </p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                    {feature}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Revenu par plan</CardTitle>
            <CardDescription>Contribution au MRR</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {planDistribution.map((plan) => (
              <div key={plan.id}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">{plan.label}</span>
                  <span className="text-muted-foreground">{formatMGA(plan.mrr)}</span>
                </div>
                <ProgressBar
                  value={plan.share}
                  variant={
                    plan.id === 'enterprise'
                      ? 'success'
                      : plan.id === 'pro'
                      ? 'default'
                      : 'warning'
                  }
                  className="mt-2"
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {plan.share}% du MRR · {plan.organizations} organisations
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Factures récentes</CardTitle>
              <CardDescription>Historique de facturation de la plateforme.</CardDescription>
            </div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-9 rounded-md border border-border bg-surface px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              aria-label="Filtrer les factures"
            >
              <option value="all">Toutes</option>
              <option value="paid">Payées</option>
              <option value="pending">En attente</option>
              <option value="failed">Échouées</option>
            </select>
          </CardHeader>
          <CardContent className="p-0 pb-2">
            <div className="overflow-x-auto">
              <Table className="border-0">
                <TableHead>
                  <TableRow>
                    <TableHeader>Facture</TableHeader>
                    <TableHeader>Organisation</TableHeader>
                    <TableHeader>Plan</TableHeader>
                    <TableHeader>Montant</TableHeader>
                    <TableHeader>Statut</TableHeader>
                    <TableHeader>Échéance</TableHeader>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {invoices.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                        Aucune facture pour ce filtre.
                      </TableCell>
                    </TableRow>
                  ) : (
                    invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-mono text-xs">{invoice.id}</TableCell>
                        <TableCell className="text-sm">{invoice.organizationName}</TableCell>
                        <TableCell>
                          <Badge variant="muted">{PLAN_LABELS[invoice.plan]}</Badge>
                        </TableCell>
                        <TableCell className="text-sm font-medium">
                          {formatMGA(invoice.amount)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={invoiceStatusVariant(invoice.status)} className="gap-1">
                            {invoiceStatusIcon(invoice.status)}
                            {invoiceStatusLabel(invoice.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(invoice.dueAt)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Receipt className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">Recouvrement automatisé</p>
          <p className="text-xs text-muted-foreground">
            Les factures sont générées le 1er de chaque mois et les relances sont envoyées
            automatiquement après 7 jours d'impayé.
          </p>
        </div>
      </div>
    </Container>
  );
}
