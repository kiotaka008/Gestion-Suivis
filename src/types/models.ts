/**
 * Rôles de la plateforme SaaS :
 * - super_admin : équipe ALTIORA-PREST (éditeur du SaaS)
 * - admin       : administrateur de l'entreprise cliente (abonné)
 * - manager     : responsable d'équipe côté client
 * - member      : collaborateur / membre côté client
 */
export type Role = 'super_admin' | 'admin' | 'manager' | 'member';

export type PlanId = 'starter' | 'pro' | 'enterprise';
export type OrganizationStatus = 'active' | 'trial' | 'suspended';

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
  organizationName?: string;
  plan?: PlanId;
  lastLoginAt?: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: PlanId;
  status: OrganizationStatus;
  seats: number;
  seatsUsed: number;
  mrr: number;
  ownerName: string;
  ownerEmail: string;
  country: string;
  createdAt: string;
  renewalDate: string;
}

export type InvoiceStatus = 'paid' | 'pending' | 'failed';

export interface Invoice {
  id: string;
  organizationId: string;
  organizationName: string;
  plan: PlanId;
  amount: number;
  status: InvoiceStatus;
  issuedAt: string;
  dueAt: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'support' | 'finance';
  isActive: boolean;
  lastActiveAt: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: ActivityStatus;
  priority: Priority;
  progress: number;
  assigneeId?: string;
  assignee?: User;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  type: 'project' | 'activity' | 'comment' | 'deadline' | 'ai' | 'user';
  title: string;
  message?: string;
  isRead: boolean;
  createdAt: string;
}