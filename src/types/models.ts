/** super_admin : équipe éditeur du SaaS ; admin, manager, member : entreprise cliente. */
export type Role = 'super_admin' | 'admin' | 'manager' | 'member';

export type PlanId = 'starter' | 'pro' | 'enterprise';
export type OrganizationStatus = 'active' | 'trial' | 'suspended';
export type InvoiceStatus = 'paid' | 'pending' | 'failed';
export type PlatformRole = 'super_admin' | 'support' | 'finance';

/** Montants en euros (référence des tarifs), affichés en ariary. */
export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: PlanId;
  requestedPlan?: PlanId | null;
  status: OrganizationStatus;
  seats: number;
  seatsUsed: number;
  mrr: number;
  activeProjects: number;
  ownerName?: string | null;
  ownerEmail?: string | null;
  country?: string | null;
  contactEmail?: string | null;
  website?: string | null;
  createdAt: string;
  renewalDate?: string | null;
}

export interface Invoice {
  id: string;
  number: string;
  organizationId: string;
  organizationName: string;
  plan: PlanId;
  amount: number;
  status: InvoiceStatus;
  issuedAt: string;
  dueAt: string;
  paidAt?: string | null;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: PlatformRole;
  isActive: boolean;
  lastActiveAt?: string | null;
}

export interface PlatformStats {
  organizations: number;
  activeOrganizations: number;
  trialOrganizations: number;
  suspendedOrganizations: number;
  activeUsers: number;
  mrr: number;
  collectedThisMonth: number;
  pendingAmount: number;
  revenue: { labels: string[]; data: number[] };
  planDistribution: { id: PlanId; organizations: number; mrr: number; share: number }[];
  recentOrganizations: Organization[];
  alerts: { id: string; type: 'info' | 'warning' | 'danger'; title: string; description: string }[];
  activity: { id: string; title: string; description: string; at: string | null }[];
}

export interface PlatformSettings {
  name: string;
  domain: string;
  supportEmail: string;
  trialDays: number;
  currency: string;
  selfSignup: boolean;
  aiAssistant: boolean;
  maintenance: boolean;
}

export interface NotificationPreferences {
  project: boolean;
  activity: boolean;
  deadline: boolean;
}

export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'archived';
export type ActivityStatus = 'todo' | 'in_progress' | 'done' | 'blocked';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
  organizationId?: string;
  lastLoginAt?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  priority: Priority;
  progress: number;
  ownerId: string;
  owner?: User;
  memberIds: string[];
  members?: User[];
  startDate?: string;
  dueDate?: string;
  isOverdue?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  projectId: string;
  projectName?: string;
  title: string;
  description?: string;
  status: ActivityStatus;
  priority: Priority;
  progress: number;
  assigneeId?: string;
  assignee?: User;
  startDate?: string;
  dueDate?: string;
  isOverdue?: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType = 'project' | 'activity' | 'comment' | 'deadline' | 'ai' | 'user';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  isRead: boolean;
  createdAt: string;
}

/** Séries de graphique : { labels, datasets: [{ label, data }] }. */
export interface ChartSeries {
  labels: string[];
  datasets: { label: string; data: number[] }[];
}

/** Répartition simple : { labels, data }. */
export interface Distribution {
  labels: string[];
  data: number[];
}

/** Réponse de GET /api/dashboard/stats. */
export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  overdueProjects: number;
  totalActivities: number;
  completedActivities: number;
  overdueActivities: number;
  monthlyEvolution: ChartSeries;
  statusDistribution: Distribution;
  tasksPerWeek: ChartSeries;
  upcomingDeadlines: Project[];
  recentActivities: Activity[];
}

/** Réponse de GET /api/reports/overview. */
export interface Report {
  scope: { type: string; id?: string; name?: string | null };
  period: { code: string; from: string; to: string };
  totalActivities: number;
  completedActivities: number;
  inProgressActivities: number;
  todoActivities: number;
  overdueActivities: number;
  completionRate: number;
  overdueRate: number;
  averageCompletionDays?: number;
  totalProjects: number;
  overdueProjects: number;
  monthlyEvolution: ChartSeries;
  statusDistribution: Distribution;
  priorityDistribution: Distribution;
  projectsSummary: { id: string; name: string; progress: number; status: ProjectStatus }[];
}

/** Action de l'historique (GET /api/{projects|activities|users}/{id}/history). */
export interface HistoryEvent {
  id: string;
  /** Code technique : project.updated, activity.created, user.login... */
  action: string;
  entityType: 'project' | 'activity' | 'user' | string;
  entityId: string;
  /** Phrase lisible en français, construite par le backend. */
  description: string;
  /** Auteur (nom seulement) ; null pour une action automatique. */
  author: { id: string; name: string } | null;
  fields: string[];
  status: string | null;
  createdAt: string;
}
