import { useState, type FormEvent } from 'react';
import { Building2, Mail, User as UserIcon, Users } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { formatMGA, PLAN_PRICES_EUR } from '../../utils/currency';
import type { Organization, PlanId } from '../../types/models';

export interface CreateOrganizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (organization: Organization) => void;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function CreateOrganizationModal({ isOpen, onClose, onCreate }: CreateOrganizationModalProps) {
  const [name, setName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [country, setCountry] = useState('Madagascar');
  const [plan, setPlan] = useState<PlanId>('pro');
  const [seats, setSeats] = useState('10');
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setOwnerName('');
    setOwnerEmail('');
    setCountry('Madagascar');
    setPlan('pro');
    setSeats('10');
    setError(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Le nom de l'organisation est obligatoire.");
      return;
    }
    if (!ownerEmail.trim() || !ownerEmail.includes('@')) {
      setError('Veuillez saisir un email administrateur valide.');
      return;
    }

    const seatCount = Number(seats);
    if (!Number.isFinite(seatCount) || seatCount < 1) {
      setError('Le nombre de sièges doit être supérieur à 0.');
      return;
    }

    const now = new Date();
    const renewal = new Date(now);
    renewal.setDate(renewal.getDate() + 14);

    onCreate({
      id: `org-${Date.now()}`,
      name: name.trim(),
      slug: slugify(name),
      plan,
      status: 'trial',
      seats: seatCount,
      seatsUsed: 1,
      mrr: 0,
      ownerName: ownerName.trim() || 'Administrateur',
      ownerEmail: ownerEmail.trim().toLowerCase(),
      country: country.trim() || '—',
      createdAt: now.toISOString(),
      renewalDate: renewal.toISOString(),
    });

    reset();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Nouvelle organisation"
      description="Créez un espace client et démarrez un essai gratuit."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={handleClose}>
            Annuler
          </Button>
          <Button type="submit" form="create-organization-form">
            Créer l'organisation
          </Button>
        </>
      }
    >
      {error && (
        <Alert variant="danger" className="mb-4">
          {error}
        </Alert>
      )}

      <form id="create-organization-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Nom de l'organisation"
          name="organizationName"
          placeholder="Ex : Nova Industries"
          leftIcon={<Building2 className="h-4 w-4" />}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Administrateur"
            name="ownerName"
            placeholder="Nom complet"
            leftIcon={<UserIcon className="h-4 w-4" />}
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
          />
          <Input
            label="Email administrateur"
            name="ownerEmail"
            type="email"
            placeholder="admin@entreprise.com"
            leftIcon={<Mail className="h-4 w-4" />}
            value={ownerEmail}
            onChange={(e) => setOwnerEmail(e.target.value)}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Pays"
            name="country"
            placeholder="Madagascar"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
          <Input
            label="Sièges"
            name="seats"
            type="number"
            min={1}
            leftIcon={<Users className="h-4 w-4" />}
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
          />
        </div>

        <Select
          label="Plan initial"
          name="plan"
          value={plan}
          onChange={(e) => setPlan(e.target.value as PlanId)}
          options={[
            { value: 'starter', label: `Starter — ${formatMGA(PLAN_PRICES_EUR.starter)} / mois` },
            { value: 'pro', label: `Pro — ${formatMGA(PLAN_PRICES_EUR.pro)} / mois` },
            { value: 'enterprise', label: `Enterprise — ${formatMGA(PLAN_PRICES_EUR.enterprise)} / mois` },
          ]}
        />

        <p className="rounded-lg bg-info/10 p-3 text-xs text-info">
          Un essai de 14 jours est appliqué par défaut. La facturation démarre à la fin de
          la période d'essai.
        </p>
      </form>
    </Modal>
  );
}
