import type { Role } from '../types/models';
import { ROUTES } from '../constants/routes';

/**
 * ⚠️ ATTENTION — SÉCURITÉ
 *
 * Ces helpers ne servent QU'À adapter l'affichage côté UI.
 * Ils ne constituent PAS une protection de sécurité.
 *
 * Le backend doit vérifier :
 *   - l'identité de l'utilisateur
 *   - son rôle
 *   - son organisation (multi-tenant)
 *   - la ressource demandée
 *
 * Un utilisateur malveillant peut modifier le JS dans son navigateur.
 */

const hierarchy: Record<Role, number> = {
  member: 0,
  manager: 1,
  admin: 2,
  super_admin: 3,
};

export function hasRole(userRole: Role | undefined, required: Role): boolean {
  if (!userRole) return false;
  return hierarchy[userRole] >= hierarchy[required];
}

export function isSuperAdmin(role: Role | undefined): boolean {
  return role === 'super_admin';
}

export function isClientAdmin(role: Role | undefined): boolean {
  return role === 'admin';
}

export function canManageUsers(role: Role | undefined): boolean {
  return hasRole(role, 'admin');
}

export function canManageProjects(role: Role | undefined): boolean {
  return hasRole(role, 'manager');
}

export function canDeleteProject(role: Role | undefined): boolean {
  return hasRole(role, 'admin');
}

export function canManageBilling(role: Role | undefined): boolean {
  return role === 'admin';
}

export function canAccessPlatform(role: Role | undefined): boolean {
  return role === 'super_admin';
}

/** Page d'accueil par défaut selon le rôle. */
export function getHomeRoute(role: Role | undefined): string {
  if (role === 'super_admin') return ROUTES.PLATFORM;
  return ROUTES.DASHBOARD;
}
