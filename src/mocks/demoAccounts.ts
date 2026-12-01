import type { Role, User } from '../types/models';

export interface DemoAccount {
  id: string;
  label: string;
  description: string;
  email: string;
  password: string;
  role: Role;
  user: User;
}

export const demoAccounts: DemoAccount[] = [
  {
    id: 'demo-super-admin',
    label: 'Super admin',
    description: 'Console éditeur ALTIORA-PREST',
    email: 'owner@altiora-prest.com',
    password: 'altiora2026',
    role: 'super_admin',
    user: {
      id: 'sa-001',
      name: 'Nadia Rakoto',
      email: 'owner@altiora-prest.com',
      role: 'super_admin',
      isActive: true,
      createdAt: '2024-06-01T09:00:00Z',
      organizationName: 'ALTIORA-PREST',
      plan: 'enterprise',
      lastLoginAt: '2026-11-29T08:42:00Z',
    },
  },
  {
    id: 'demo-client-admin',
    label: 'Admin client',
    description: 'Administrateur de l’entreprise Acme Digital',
    email: 'admin@acme.com',
    password: 'demo1234',
    role: 'admin',
    user: {
      id: 'u-001',
      name: 'Rickael Brayan',
      email: 'admin@acme.com',
      role: 'admin',
      isActive: true,
      createdAt: '2025-01-10T09:00:00Z',
      organizationId: 'org-001',
      organizationName: 'Acme Digital',
      plan: 'pro',
      lastLoginAt: '2026-11-29T07:30:00Z',
    },
  },
  {
    id: 'demo-member',
    label: 'Membre',
    description: 'Collaboratrice de l’équipe Acme Digital',
    email: 'agathe@acme.com',
    password: 'demo1234',
    role: 'member',
    user: {
      id: 'u-004',
      name: 'Agathe Tsiresimiady',
      email: 'agathe@acme.com',
      role: 'member',
      isActive: true,
      createdAt: '2025-02-01T09:00:00Z',
      organizationId: 'org-001',
      organizationName: 'Acme Digital',
      plan: 'pro',
      lastLoginAt: '2026-11-28T16:20:00Z',
    },
  },
];

export function findDemoAccount(email: string, password: string): DemoAccount | undefined {
  return demoAccounts.find(
    (account) =>
      account.email.toLowerCase() === email.trim().toLowerCase() && account.password === password
  );
}

export function findDemoAccountByEmail(email: string): DemoAccount | undefined {
  return demoAccounts.find(
    (account) => account.email.toLowerCase() === email.trim().toLowerCase()
  );
}
