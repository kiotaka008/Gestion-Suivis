import { useState, type FormEvent } from 'react';
import { Modal } from '../ui/Modal';
import { Spinner } from '../ui/Spinner';
import { organizationService } from '../../services/organizationService';
import { messageErreur, useChargement } from '../../hooks/useChargement';
import type { Organization } from '../../types/models';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  CreditCard,
  Globe,
  Mail,
  MapPin,
  ShieldAlert,
  Trash2,
  Users,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Alert } from '../ui/Alert';
import { ProgressBar } from '../ui/ProgressBar';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES } from '../../constants/routes';
import { formatMGA, PLAN_LABELS, PLAN_PRICES_EUR } from '../../utils/currency';

const PLAN_VARIANTS: Record<string, 'muted' | 'info' | 'default'> = {
  starter: 'muted',
  pro: 'info',
  enterprise: 'default',
};

const COUNTRIES = [
  { value: '', label: '—' },
  ...['Madagascar', 'Maurice', 'France', 'Belgique', 'Suisse', 'Canada', 'Kenya'].map((p) => ({ value: p, label: p })),
];

export function OrganizationSection() {
  const { data, setData, error, isLoading } = useChargement(organizationService.get);
  if (isLoading) return <Spinner />;
  if (!data) return <Alert variant="danger">{error ?? 'Organisation introuvable.'}</Alert>;
  return <FormulaireOrganisation organization={data} onChange={setData} />;
}

function FormulaireOrganisation({
  organization,
  onChange,
}: {
  organization: Organization;
  onChange: (organization: Organization) => void;
}) {
  const { refresh } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(organization.name);
  const [email, setEmail] = useState(organization.contactEmail ?? '');
  const [country, setCountry] = useState(organization.country ?? '');
  const [website, setWebsite] = useState(organization.website ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { plan, seats: seatsTotal, seatsUsed } = organization;
  const pays = COUNTRIES.some((p) => p.value === country)
    ? COUNTRIES
    : [...COUNTRIES, { value: country, label: country }];

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setSuccess(false);
    setError(null);
    try {
      onChange(
        await organizationService.update({
          name: name.trim(),
          contactEmail: email.trim(),
          country,
          website: website.trim(),
        })
      );
      setSuccess(true);
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsSaving(false);
    }
  };

  const fermerSuppression = () => {
    setDeleteOpen(false);
    setDeletePassword('');
    setDeleteError(null);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await organizationService.remove(deletePassword);
      await refresh();
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      setDeleteError(messageErreur(err));
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Organisation</h2>
        <p className="text-sm text-muted-foreground">
          Gérez le profil de votre entreprise et votre abonnement ALTIORA-PREST.
        </p>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {success && <Alert variant="success">Les informations de l'organisation ont été mises à jour.</Alert>}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-muted-foreground" />
            Profil de l'organisation
          </CardTitle>
          <CardDescription>
            Ces informations apparaissent sur vos factures et invitations.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Nom de l'organisation"
              name="organizationName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              leftIcon={<Building2 className="h-4 w-4" />}
              required
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Email de contact"
                name="organizationEmail"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
              />
              <Select
                label="Pays"
                name="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                options={pays}
              />
            </div>
            <Input
              label="Site web"
              name="website"
              type="url"
              placeholder="https://votre-entreprise.com"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              leftIcon={<Globe className="h-4 w-4" />}
            />
            <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" />
              Identifiant de l'organisation : {organization.slug}
            </div>
            <div className="flex justify-end">
              <Button type="submit" isLoading={isSaving}>
                Enregistrer
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-muted-foreground" />
            Abonnement
          </CardTitle>
          <CardDescription>
            Votre plan actuel, vos sièges et votre prochaine échéance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Plan actuel</span>
              <Badge variant={PLAN_VARIANTS[plan] ?? 'info'}>
                {PLAN_LABELS[plan]}
              </Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(ROUTES.BILLING)}
            >
              Gérer l'abonnement
            </Button>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Users className="h-4 w-4" />
                Sièges utilisés
              </span>
              <span className="font-medium text-foreground">
                {seatsUsed} / {seatsTotal}
              </span>
            </div>
            <ProgressBar
              value={seatsUsed}
              max={seatsTotal}
              variant={seatsUsed / seatsTotal > 0.85 ? 'warning' : 'default'}
            />
          </div>

          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Prochaine facturation</p>
              <p className="mt-1 font-medium text-foreground">
                {organization.renewalDate
                  ? new Date(organization.renewalDate).toLocaleDateString('fr-FR', { dateStyle: 'long' })
                  : '—'}
              </p>
            </div>
            <div className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">Montant mensuel</p>
              <p className="mt-1 font-medium text-foreground">
                {formatMGA(PLAN_PRICES_EUR[plan])} / mois
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-danger">
            <ShieldAlert className="h-5 w-5" />
            Zone de danger
          </CardTitle>
          <CardDescription>
            Ces actions sont sensibles et peuvent être irréversibles.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-foreground">Supprimer l'organisation</p>
                <p className="text-xs text-muted-foreground">
                  Supprime définitivement l'organisation, ses projets et ses données.
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 className="h-4 w-4" />}
                onClick={() => setDeleteOpen(true)}
              >
                Supprimer
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Modal
        isOpen={deleteOpen}
        onClose={fermerSuppression}
        title="Supprimer l'organisation ?"
        description="Tous les projets, activités et membres seront définitivement supprimés. Cette action est irréversible."
        footer={
          <>
            <Button variant="outline" onClick={fermerSuppression} disabled={isDeleting}>
              Annuler
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} isLoading={isDeleting} disabled={!deletePassword}>
              Supprimer définitivement
            </Button>
          </>
        }
      >
        {deleteError && (
          <Alert variant="danger" className="mb-4">
            {deleteError}
          </Alert>
        )}
        <Input
          label="Votre mot de passe"
          name="deletePassword"
          isPassword
          autoComplete="current-password"
          value={deletePassword}
          onChange={(e) => setDeletePassword(e.target.value)}
        />
      </Modal>
    </div>
  );
}
