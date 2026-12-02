import { useMemo, useState } from 'react';
import { UserPlus, ShieldCheck, Mail, Clock, Search, MoreVertical, UserCog } from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Alert } from '../components/ui/Alert';
import { Dropdown } from '../components/ui/Dropdown';
import { StatCard } from '../components/dashboard/StatCard';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/Table';
import { platformService } from '../services/platformService';
import { messageErreur, useChargement } from '../hooks/useChargement';
import type { PlatformRole, PlatformUser } from '../types/models';

const ROLE_LABELS: Record<PlatformRole, string> = {
  super_admin: 'Super administrateur',
  support: 'Support',
  finance: 'Finance',
};

const ROLE_VARIANTS: Record<PlatformRole, 'default' | 'info' | 'warning'> = {
  super_admin: 'default',
  support: 'info',
  finance: 'warning',
};

const AUCUN: PlatformUser[] = [];

function formatDateTime(value?: string | null) {
  if (!value) return 'Jamais connecté';
  return new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function PlatformUsersPage() {
  const { data, setData, error: erreurPage, setError: setErreurPage } = useChargement(platformService.team);
  const team = data ?? AUCUN;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PlatformRole>('support');
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return team;
    const q = search.toLowerCase();
    return team.filter(
      (member) =>
        member.name.toLowerCase().includes(q) || member.email.toLowerCase().includes(q)
    );
  }, [team, search]);

  const handleInvite = async () => {
    setError(null);
    if (!name.trim()) {
      setError('Le nom est obligatoire.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Veuillez saisir un email valide.');
      return;
    }

    setIsSubmitting(true);
    try {
      const membre = await platformService.invite({ name: name.trim(), email: email.trim().toLowerCase(), role });
      setData((avant) => [membre, ...(avant ?? [])]);
      setName('');
      setEmail('');
      setRole('support');
      setIsInviteOpen(false);
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (member: PlatformUser) => {
    setErreurPage(null);
    try {
      const maj = await platformService.setMemberActive(member.id, !member.isActive);
      setData((avant) => (avant ?? []).map((item) => (item.id === maj.id ? maj : item)));
    } catch (err) {
      setErreurPage(messageErreur(err));
    }
  };

  return (
    <Container className="py-6">
      <PageHeader
        title="Équipe éditeur"
        description="Gérez les accès à la console d'administration d'ALTIORA-PREST."
        actions={
          <Button leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setIsInviteOpen(true)}>
            Inviter un membre
          </Button>
        }
      />

      {erreurPage && (
        <Alert variant="danger" className="mt-6">
          {erreurPage}
        </Alert>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <StatCard
          label="Membres de l'équipe"
          value={team.length}
          icon={<ShieldCheck className="h-6 w-6" />}
        />
        <StatCard
          label="Super administrateurs"
          value={team.filter((member) => member.role === 'super_admin').length}
          icon={<UserCog className="h-6 w-6" />}
          variant="success"
        />
        <StatCard
          label="Actifs"
          value={team.filter((member) => member.isActive).length}
          icon={<Mail className="h-6 w-6" />}
        />
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un membre..."
            className="h-10 w-full rounded-md border border-border bg-surface pl-10 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <p className="text-xs text-muted-foreground sm:ml-auto">
          Les accès à la console sont réservés aux employés ALTIORA-PREST.
        </p>
      </div>

      <div className="mt-6 overflow-x-auto rounded-lg border border-border bg-surface">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Membre</TableHeader>
              <TableHeader>Rôle</TableHeader>
              <TableHeader>Statut</TableHeader>
              <TableHeader>Dernière activité</TableHeader>
              <TableHeader className="text-right">Actions</TableHeader>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar name={member.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{member.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={ROLE_VARIANTS[member.role]}>{ROLE_LABELS[member.role]}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={member.isActive ? 'success' : 'muted'}>
                    {member.isActive ? 'Actif' : 'Inactif'}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(member.lastActiveAt)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <Dropdown
                    trigger={
                      <button
                        className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                        aria-label={`Actions pour ${member.name}`}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    }
                    items={[
                      {
                        label: member.isActive ? 'Désactiver' : 'Réactiver',
                        icon: <UserCog className="h-4 w-4" />,
                        onClick: () => void toggleActive(member),
                      },
                    ]}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Modal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        title="Inviter un membre"
        description="Ajoutez un collaborateur à l'équipe éditeur."
        footer={
          <>
            <Button variant="outline" onClick={() => setIsInviteOpen(false)}>
              Annuler
            </Button>
            <Button onClick={() => void handleInvite()} isLoading={isSubmitting}>
              Envoyer l'invitation
            </Button>
          </>
        }
      >
        {error && (
          <Alert variant="danger" className="mb-4">
            {error}
          </Alert>
        )}
        <div className="space-y-4">
          <Input
            label="Nom complet"
            name="memberName"
            placeholder="Ex : Lalaina Rabe"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Email professionnel"
            name="memberEmail"
            type="email"
            placeholder="prenom@altiora-prest.com"
            leftIcon={<Mail className="h-4 w-4" />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Select
            label="Rôle plateforme"
            name="memberRole"
            value={role}
            onChange={(e) => setRole(e.target.value as PlatformRole)}
            options={[
              { value: 'support', label: 'Support client' },
              { value: 'finance', label: 'Finance' },
              { value: 'super_admin', label: 'Super administrateur' },
            ]}
          />
        </div>
      </Modal>
    </Container>
  );
}
