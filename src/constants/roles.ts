import type { Role } from '../types/models';

export const ROLES: Record<Role, Role> = {
  super_admin: 'super_admin',
  admin: 'admin',
  manager: 'manager',
  member: 'member',
};

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super administrateur',
  admin: 'Administrateur client',
  manager: 'Responsable',
  member: 'Membre',
};

export const ROLE_SHORT_LABELS: Record<Role, string> = {
  super_admin: 'Éditeur',
  admin: 'Admin client',
  manager: 'Responsable',
  member: 'Membre',
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: 'Accès complet à la plateforme ALTIORA-PREST et à toutes les organisations.',
  admin: 'Pilote l’organisation, les abonnements et les accès de votre entreprise.',
  manager: 'Gère les projets, les activités et les équipes qui lui sont rattachées.',
  member: 'Accède à son espace de travail, à ses projets et à ses tâches.',
};

/** Rôles autorisés à accéder à l'espace client (hors console éditeur). */
export const CLIENT_ROLES: Role[] = ['admin', 'manager', 'member'];

/** Rôles autorisés à administrer une organisation cliente. */
export const ORGANIZATION_ADMIN_ROLES: Role[] = ['admin'];
