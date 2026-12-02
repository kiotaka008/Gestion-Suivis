import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { NAV_ITEMS_BY_ROLE, ROUTES } from '../../constants/routes';
import { ROLE_LABELS } from '../../constants/roles';
import { useAuth } from '../../hooks/useAuth';
import { BrandLogo } from '../brand/BrandLogo';
import { cn } from '../../utils/cn';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuth();
  const role = user?.role ?? 'member';
  const navigation = NAV_ITEMS_BY_ROLE[role];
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
        <div className="flex h-16 items-center justify-between border-b border-border px-6">
          <BrandLogo variant="onLight" size="sm" />
          <button
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="border-b border-border px-6 py-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {role === 'super_admin' ? 'Console éditeur' : ROLE_LABELS[role]}
        </p>

        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {navigation.primary.map((item) => (
              <li key={item.path}>
                <NavLink to={item.path} end={item.path === ROUTES.DASHBOARD || item.path === ROUTES.PLATFORM} onClick={onClose} className={linkClass}>
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="border-t border-border p-4">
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
        </div>
      </aside>
    </>
  );
}