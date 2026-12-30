import {
  Home,
  FolderKanban,
  ClipboardList,
  Users,
  BarChart3,
  Settings,
  Bot,
  Bell,
  Building2,
  CreditCard,
  LayoutDashboard,
  ListChecks,
  Receipt,
  ShieldCheck,
  CircleHelp,
} from 'lucide-react';
import type { Role } from '../types/models';

export const ROUTES = {
  // Authentification
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  HELP: '/help',

  // Espace client
  DASHBOARD: '/',
  AUTH_HELP: '/workspace/help',
  PROJECTS: '/projects',
  ACTIVITIES: '/activities',
  USERS: '/users',
  REPORTS: '/reports',
  BILLING: '/billing',
  NOTIFICATIONS: '/notifications',
  SETTINGS: '/settings',
  AI_ASSISTANT: '/ai',

  // Console éditeur (super admin)
  PLATFORM: '/platform',
  PLATFORM_ORGANIZATIONS: '/platform/organizations',
  PLATFORM_SUBSCRIPTIONS: '/platform/subscriptions',
  PLATFORM_USERS: '/platform/users',
  PLATFORM_SETTINGS: '/platform/settings',
} as const;

export interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface RoleNavigation {
  primary: NavItem[];
  secondary: NavItem[];
}

export const NAV_ITEMS_BY_ROLE: Record<Role, RoleNavigation> = {
  super_admin: {
    primary: [
      { label: 'Vue plateforme', path: ROUTES.PLATFORM, icon: LayoutDashboard },
      { label: 'Organisations', path: ROUTES.PLATFORM_ORGANIZATIONS, icon: Building2 },
      { label: 'Abonnements', path: ROUTES.PLATFORM_SUBSCRIPTIONS, icon: CreditCard },
      { label: 'Équipe éditeur', path: ROUTES.PLATFORM_USERS, icon: ShieldCheck },
    ],
    secondary: [
      { label: 'Paramètres plateforme', path: ROUTES.PLATFORM_SETTINGS, icon: Settings },
      { label: "Centre d'aide", path: ROUTES.AUTH_HELP, icon: CircleHelp },
    ],
  },
  admin: {
    primary: [
      { label: 'Tableau de bord', path: ROUTES.DASHBOARD, icon: Home },
      { label: 'Projets', path: ROUTES.PROJECTS, icon: FolderKanban },
      { label: 'Activités', path: ROUTES.ACTIVITIES, icon: ClipboardList },
      { label: 'Équipe', path: ROUTES.USERS, icon: Users },
      { label: 'Rapports', path: ROUTES.REPORTS, icon: BarChart3 },
      { label: 'Assistant IA', path: ROUTES.AI_ASSISTANT, icon: Bot },
    ],
    secondary: [
      { label: 'Abonnement', path: ROUTES.BILLING, icon: Receipt },
      { label: 'Notifications', path: ROUTES.NOTIFICATIONS, icon: Bell },
      { label: 'Paramètres', path: ROUTES.SETTINGS, icon: Settings },
      { label: "Centre d'aide", path: ROUTES.AUTH_HELP, icon: CircleHelp },
    ],
  },
  manager: {
    primary: [
      { label: 'Tableau de bord', path: ROUTES.DASHBOARD, icon: Home },
      { label: 'Projets', path: ROUTES.PROJECTS, icon: FolderKanban },
      { label: 'Activités', path: ROUTES.ACTIVITIES, icon: ClipboardList },
      { label: 'Équipe', path: ROUTES.USERS, icon: Users },
      { label: 'Rapports', path: ROUTES.REPORTS, icon: BarChart3 },
      { label: 'Assistant IA', path: ROUTES.AI_ASSISTANT, icon: Bot },
    ],
    secondary: [
      { label: 'Notifications', path: ROUTES.NOTIFICATIONS, icon: Bell },
      { label: 'Paramètres', path: ROUTES.SETTINGS, icon: Settings },
      { label: "Centre d'aide", path: ROUTES.AUTH_HELP, icon: CircleHelp },
    ],
  },
  member: {
    primary: [
      { label: 'Mon espace', path: ROUTES.DASHBOARD, icon: Home },
      { label: 'Mes projets', path: ROUTES.PROJECTS, icon: FolderKanban },
      { label: 'Mes tâches', path: ROUTES.ACTIVITIES, icon: ListChecks },
      { label: 'Assistant IA', path: ROUTES.AI_ASSISTANT, icon: Bot },
    ],
    secondary: [
      { label: 'Notifications', path: ROUTES.NOTIFICATIONS, icon: Bell },
      { label: 'Paramètres', path: ROUTES.SETTINGS, icon: Settings },
      { label: "Centre d'aide", path: ROUTES.AUTH_HELP, icon: CircleHelp },
    ],
  },
};
