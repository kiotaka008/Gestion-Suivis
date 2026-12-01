import { NavLink } from 'react-router-dom';
import { X, Sparkles } from 'lucide-react';
import { NAV_ITEMS_BY_ROLE, ROUTES } from '../../constants/routes';
import { ROLE_LABELS } from '../../constants/roles';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../utils/cn';
import { BrandLogo } from '../brand/BrandLogo';
import { Avatar } from '../ui/Avatar';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const PLAN_LABELS: Record<string, string> = {
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuth();
  const role = user?.role ?? 'member';
  const navigation = NAV_ITEMS_BY_ROLE[role];
  const isPlatform = role === 'super_admin';

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
      isActive
        ? 'bg-primary/10 text-primary'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    );

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300',
          'lg:static lg:translate-x-0 lg:z-auto',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Navigation principale"
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
          <BrandLogo variant="onLight" size="sm" />
          <button
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 border-b border-border px-5 py-3">
          <div className="flex items-center gap-2">
            {isPlatform ? (
              <Sparkles className="h-4 w-4 text-indigo-500" />
            ) : (
              <span className="flex h-2 w-2 rounded-full bg-success" />
            )}
            <p className="truncate text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {isPlatform ? 'Console éditeur' : user?.organizationName ?? 'Mon organisation'}
            </p>
          </div>
          <p className="mt-1 truncate text-[11px] text-muted-foreground/80">
            {isPlatform
              ? 'Pilotage de la plateforme SaaS'
              : `Plan ${PLAN_LABELS[user?.plan ?? ''] ?? '—'} · ${ROLE_LABELS[role]}`}
          </p>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {navigation.primary.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === ROUTES.DASHBOARD || item.path === ROUTES.PLATFORM}
                  onClick={onClose}
                  className={linkClass}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-border p-4">
          <ul className="space-y-1">
            {navigation.secondary.map((item) => (
              <li key={item.path}>
                <NavLink to={item.path} onClick={onClose} className={linkClass}>
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3">
            <Avatar name={user?.name ?? 'Utilisateur'} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {user?.name ?? 'Utilisateur'}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {ROLE_LABELS[role]}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
