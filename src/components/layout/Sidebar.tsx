import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { NAV_ITEMS_BY_ROLE, ROUTES } from '../../constants/routes';
import { ROLE_LABELS } from '../../constants/roles';
import { useAuth } from '../../hooks/useAuth';
import { BrandLogo } from '../brand/BrandLogo';
import { cn } from '../../utils/cn';
import { useMediaQuery } from '../../hooks/useMediaQuery';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user } = useAuth();
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const isHidden = !isDesktop && !isOpen;
  const role = user?.role ?? 'member';
  const navigation = NAV_ITEMS_BY_ROLE[role];
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue',
      isActive
        ? 'bg-white/12 text-white shadow-sm before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-brand-blue'
        : 'text-white/75 hover:bg-white/8 hover:text-white'
    );

  useEffect(() => {
    if (!isOpen || isDesktop) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isDesktop, isOpen, onClose]);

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
      id="primary-navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-brand-navy text-white transition-transform duration-300',
          'lg:static lg:translate-x-0 lg:z-auto',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        aria-label="Navigation principale"
        aria-hidden={isHidden}
        inert={isHidden}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
          <BrandLogo variant="onDark" size="sm" />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-white/75 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="border-b border-white/10 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-brand-blue">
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

        <div className="border-t border-white/10 p-4">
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