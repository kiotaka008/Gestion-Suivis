import { Menu, Search, Bell, LogOut, User as UserIcon, Settings as SettingsIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Avatar } from '../ui/Avatar';
import { Dropdown } from '../ui/Dropdown';
import { Badge } from '../ui/Badge';
import { ROUTES } from '../../constants/routes';
import { ROLE_LABELS } from '../../constants/roles';
import { useAuth } from '../../hooks/useAuth';

interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const role = user?.role ?? 'member';
  const isPlatform = role === 'super_admin';

  // Nombre de notifications non lues (mock — sera branché au backend plus tard)
  const unreadCount = 3;

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur lg:px-6">
      <button
        onClick={onMenuClick}
        className="rounded-md p-2 text-muted-foreground hover:bg-muted lg:hidden"
        aria-label="Ouvrir le menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="relative hidden max-w-md flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          placeholder={
            isPlatform
              ? 'Rechercher une organisation, un utilisateur...'
              : 'Rechercher un projet, une activité...'
          }
          className="h-9 w-full rounded-md border border-border bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          aria-label="Rechercher"
        />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <div className="hidden items-center gap-2 md:flex">
          <Badge variant={isPlatform ? 'default' : 'muted'} className="max-w-52 truncate">
            {isPlatform ? 'Console éditeur' : user?.organizationName ?? 'Mon organisation'}
          </Badge>
        </div>

        <ThemeToggle />

        <button
          onClick={() =>
            navigate(isPlatform ? ROUTES.PLATFORM : ROUTES.NOTIFICATIONS)
          }
          className="relative rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} non lues)` : ''}`}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        <Dropdown
          trigger={
            <button className="flex items-center gap-3 rounded-md p-1 hover:bg-muted">
              <Avatar name={user?.name ?? 'Utilisateur'} size="sm" />
              <div className="hidden text-left lg:block">
                <p className="max-w-32 truncate text-sm font-semibold text-foreground">
                  {user?.name ?? 'Utilisateur'}
                </p>
                <p className="max-w-32 truncate text-[11px] text-muted-foreground">
                  {ROLE_LABELS[role]}
                </p>
              </div>
            </button>
          }
          items={[
            {
              label: 'Mon profil',
              icon: <UserIcon className="h-4 w-4" />,
              onClick: () =>
                navigate(isPlatform ? ROUTES.PLATFORM_SETTINGS : ROUTES.SETTINGS),
            },
            {
              label: 'Paramètres',
              icon: <SettingsIcon className="h-4 w-4" />,
              onClick: () =>
                navigate(isPlatform ? ROUTES.PLATFORM_SETTINGS : ROUTES.SETTINGS),
            },
            {
              label: 'Se déconnecter',
              icon: <LogOut className="h-4 w-4" />,
              variant: 'danger',
              onClick: () => void handleLogout(),
            },
          ]}
        />
      </div>
    </header>
  );
}
