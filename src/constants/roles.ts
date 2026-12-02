import type { Role } from '../types/models';

export const ROLES: Record<Role, Role> = {
  super_admin: 'super_admin',
  admin: 'admin',
  manager: 'manager',
  member: 'member',
};

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super administrateur',
  admin: 'Administrateur',
  manager: 'Responsable',
  member: 'Membre',
};
