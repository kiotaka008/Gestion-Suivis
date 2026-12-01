import { User, Bell, Shield, Sliders, Plug, Building2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export type SettingsSection =
  | 'organization'
  | 'profile'
  | 'notifications'
  | 'security'
  | 'preferences'
  | 'integrations';

type Section = {
  id: SettingsSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const BASE_SECTIONS: Section[] = [
  { id: 'profile', label: 'Profil', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Sécurité', icon: Shield },
  { id: 'preferences', label: 'Préférences', icon: Sliders },
  { id: 'integrations', label: 'Intégrations', icon: Plug },
];

const ORGANIZATION_SECTION: Section = {
  id: 'organization',
  label: 'Organisation',
  icon: Building2,
};

export interface SettingsNavProps {
  active: SettingsSection;
  onChange: (section: SettingsSection) => void;
  /** Affiche la section de gestion de l'organisation (admin client). */
  isAdmin?: boolean;
}

export function SettingsNav({ active, onChange, isAdmin = false }: SettingsNavProps) {
  const sections = isAdmin ? [ORGANIZATION_SECTION, ...BASE_SECTIONS] : BASE_SECTIONS;

  return (
    <nav
      className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible"
      aria-label="Sections des paramètres"
    >
      {sections.map((section) => (
        <button
          key={section.id}
          onClick={() => onChange(section.id)}
          className={cn(
            'flex shrink-0 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary',
            active === section.id
              ? 'bg-primary/10 text-primary'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <section.icon className="h-4 w-4" />
          <span>{section.label}</span>
        </button>
      ))}
    </nav>
  );
}
