import type { Invoice, PlatformUser } from '../types/models';

export const platformStats = {
  organizations: 48,
  activeOrganizations: 43,
  trialOrganizations: 5,
  mrr: 12480,
  mrrTrend: 8.4,
  activeUsers: 1284,
  usersTrend: 12.6,
  retention: 96.2,
  retentionTrend: 1.8,
  churn: 3.8,
  churnTrend: -0.6,
};

export const platformRevenue = {
  labels: ['Déc', 'Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov'],
  data: [7200, 7600, 8100, 8500, 8900, 9400, 9900, 10400, 10850, 11300, 11800, 12480],
};

export const planDistribution = [
  { id: 'starter', label: 'Starter', organizations: 18, mrr: 882, share: 7 },
  { id: 'pro', label: 'Pro', organizations: 22, mrr: 5478, share: 44 },
  { id: 'enterprise', label: 'Enterprise', organizations: 8, mrr: 6120, share: 49 },
];

export const platformInvoices: Invoice[] = [
  {
    id: 'INV-2026-112',
    organizationId: 'org-002',
    organizationName: 'Nova Industries',
    plan: 'enterprise',
    amount: 1290,
    status: 'paid',
    issuedAt: '2026-11-01T09:00:00Z',
    dueAt: '2026-11-15T09:00:00Z',
  },
  {
    id: 'INV-2026-111',
    organizationId: 'org-006',
    organizationName: 'TechMada',
    plan: 'enterprise',
    amount: 990,
    status: 'paid',
    issuedAt: '2026-11-01T09:00:00Z',
    dueAt: '2026-11-15T09:00:00Z',
  },
  {
    id: 'INV-2026-110',
    organizationId: 'org-001',
    organizationName: 'Acme Digital',
    plan: 'pro',
    amount: 249,
    status: 'paid',
    issuedAt: '2026-11-01T09:00:00Z',
    dueAt: '2026-11-15T09:00:00Z',
  },
  {
    id: 'INV-2026-109',
    organizationId: 'org-001',
    organizationName: 'Acme Digital',
    plan: 'pro',
    amount: 249,
    status: 'paid',
    issuedAt: '2026-10-01T09:00:00Z',
    dueAt: '2026-10-15T09:00:00Z',
  },
  {
    id: 'INV-2026-106',
    organizationId: 'org-001',
    organizationName: 'Acme Digital',
    plan: 'pro',
    amount: 249,
    status: 'paid',
    issuedAt: '2026-09-01T09:00:00Z',
    dueAt: '2026-09-15T09:00:00Z',
  },
  {
    id: 'INV-2026-105',
    organizationId: 'org-001',
    organizationName: 'Acme Digital',
    plan: 'pro',
    amount: 249,
    status: 'paid',
    issuedAt: '2026-08-01T09:00:00Z',
    dueAt: '2026-08-15T09:00:00Z',
  },
  {
    id: 'INV-2026-104',
    organizationId: 'org-004',
    organizationName: 'GreenLog',
    plan: 'pro',
    amount: 249,
    status: 'pending',
    issuedAt: '2026-11-01T09:00:00Z',
    dueAt: '2026-11-30T09:00:00Z',
  },
  {
    id: 'INV-2026-108',
    organizationId: 'org-007',
    organizationName: 'Atelier Manga',
    plan: 'starter',
    amount: 49,
    status: 'failed',
    issuedAt: '2026-10-01T09:00:00Z',
    dueAt: '2026-10-15T09:00:00Z',
  },
  {
    id: 'INV-2026-107',
    organizationId: 'org-008',
    organizationName: 'DataBridge',
    plan: 'pro',
    amount: 249,
    status: 'paid',
    issuedAt: '2026-10-01T09:00:00Z',
    dueAt: '2026-10-15T09:00:00Z',
  },
];

export const platformTeam: PlatformUser[] = [
  {
    id: 'sa-001',
    name: 'Nadia Rakoto',
    email: 'owner@altiora-prest.com',
    role: 'super_admin',
    isActive: true,
    lastActiveAt: '2026-11-29T08:42:00Z',
  },
  {
    id: 'sa-002',
    name: 'Hery Andrianina',
    email: 'hery@altiora-prest.com',
    role: 'super_admin',
    isActive: true,
    lastActiveAt: '2026-11-28T17:10:00Z',
  },
  {
    id: 'sa-003',
    name: 'Lalaina Rabe',
    email: 'support@altiora-prest.com',
    role: 'support',
    isActive: true,
    lastActiveAt: '2026-11-29T07:25:00Z',
  },
  {
    id: 'sa-004',
    name: 'Feno Rasoanaivo',
    email: 'finance@altiora-prest.com',
    role: 'finance',
    isActive: true,
    lastActiveAt: '2026-11-27T14:05:00Z',
  },
];

export const platformAlerts = [
  {
    id: 'alert-001',
    type: 'warning' as const,
    title: 'Paiement échoué',
    description: 'Atelier Manga — facture INV-2026-108 impayée depuis 30 jours.',
  },
  {
    id: 'alert-002',
    type: 'info' as const,
    title: 'Fin d’essai proche',
    description: 'Horizon Conseil — essai Pro se termine dans 9 jours.',
  },
  {
    id: 'alert-003',
    type: 'danger' as const,
    title: 'Organisation suspendue',
    description: 'Atelier Manga est suspendue suite à un impayé.',
  },
];

export const platformActivity = [
  {
    id: 'act-001',
    title: 'Nouvelle organisation',
    description: 'Horizon Conseil a démarré un essai Pro.',
    time: 'Il y a 2 h',
  },
  {
    id: 'act-002',
    title: 'Passage Enterprise',
    description: 'Nova Industries a renouvelé son plan Enterprise.',
    time: 'Il y a 5 h',
  },
  {
    id: 'act-003',
    title: 'Nouvel utilisateur',
    description: '12 collaborateurs ont rejoint GreenLog cette semaine.',
    time: 'Hier',
  },
  {
    id: 'act-004',
    title: 'Mise à jour produit',
    description: 'Déploiement du module Rapports avancés v2.4.',
    time: 'Il y a 2 jours',
  },
];
