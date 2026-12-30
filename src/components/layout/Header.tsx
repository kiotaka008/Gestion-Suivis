import { Menu, Bell, LogOut, User as UserIcon, Settings as SettingsIcon } from 'lucide-react';
import { GlobalSearch } from './GlobalSearch';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Avatar } from '../ui/Avatar';
import { Dropdown } from '../ui/Dropdown';
import { ROUTES } from '../../constants/routes';
import { useAuth } from '../../hooks/useAuth';
import { notificationService } from '../../services/notificationService';

interface HeaderProps {
  isMenuOpen: boolean;
  onMenuClick: () => void;
}

export function Header({ isMenuOpen, onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  // L'équipe éditeur n'a ni projets ni notifications : recherche et cloche masquées.
  const estEditeur = user?.role === 'super_admin';

  // Nombre de notifications non lues, rafraîchi à chaque changement de page.
  const [unreadCount, setUnreadCount] = useState(0);
  useEffect(() => {
    if (estEditeur) return;
    let annule = false;
    notificationService
      .unreadCount()
      .then((n) => {
        if (!annule) setUnreadCount(n);
      })
      .catch(() => {
        if (!annule) setUnreadCount(0);
      });
    return () => {
      annule = true;
    };
  }, [location.pathname, estEditeur]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border/80 bg-surface/90 px-4 shadow-xs backdrop-blur-md lg:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="rounded-md p-2 text-muted-foreground hover:bg-muted lg:hidden"
        aria-label="Ouvrir le menu"
        aria-controls="primary-navigation"
        aria-expanded={isMenuOpen}
      >
        <Menu className="h-5 w-5" />
      </button>

      {!estEditeur && <GlobalSearch />}

      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />

        {!estEditeur && (
        <button
          type="button"
          onClick={() => navigate(ROUTES.NOTIFICATIONS)}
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
        )}

        <Dropdown
          trigger={
            <button type="button" aria-label="Ouvrir le menu du compte" className="flex items-center gap-3 rounded-lg p-1 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
              <Avatar name={user?.name ?? 'Utilisateur'} src={user?.avatarUrl ?? undefined} size="sm" />
            </button>
          }
          items={[
            {
              label: 'Mon profil',
              icon: <UserIcon className="h-4 w-4" />,
              onClick: () => navigate(ROUTES.SETTINGS),
            },
            {
              label: 'Paramètres',
              icon: <SettingsIcon className="h-4 w-4" />,
              onClick: () => navigate(ROUTES.SETTINGS),
            },
            {
              label: 'Se déconnecter',
              icon: <LogOut className="h-4 w-4" />,
              variant: 'danger',
              onClick: () => {
                // Efface le cookie de session côté backend, puis retour à la connexion.
                void logout().finally(() => navigate(ROUTES.LOGIN, { replace: true }));
              },
            },
          ]}
        />
      </div>
    </header>
  );
}