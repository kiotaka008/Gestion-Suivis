import { useState, type FormEvent } from 'react';
import { Building2, Globe2, Mail, Save, Receipt } from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Switch } from '../components/ui/Switch';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { platformService } from '../services/platformService';
import { messageErreur, useChargement } from '../hooks/useChargement';
import type { PlatformSettings } from '../types/models';
import { formatMGA, PLAN_LABELS, PLAN_PRICES_EUR } from '../utils/currency';

const PLAN_ORDER = ['starter', 'pro', 'enterprise'] as const;

const PLAN_SEATS: Record<string, string> = {
  starter: 'Jusqu’à 5 utilisateurs',
  pro: 'Jusqu’à 30 utilisateurs',
  enterprise: 'Utilisateurs illimités',
};

export function PlatformSettingsPage() {
  const { data, error, isLoading } = useChargement(platformService.settings);
  if (isLoading || !data) {
    return (
      <Container className="flex justify-center py-16">
        {isLoading ? <Spinner size="lg" /> : <Alert variant="danger">{error ?? 'Chargement impossible.'}</Alert>}
      </Container>
    );
  }
  return <Formulaire initial={data} />;
}

function Formulaire({ initial }: { initial: PlatformSettings }) {
  const [name, setName] = useState(initial.name);
  const [domain, setDomain] = useState(initial.domain);
  const [supportEmail, setSupportEmail] = useState(initial.supportEmail);
  const [trialDays, setTrialDays] = useState(String(initial.trialDays));
  const [currency, setCurrency] = useState(initial.currency);
  const [selfSignup, setSelfSignup] = useState(initial.selfSignup);
  const [aiAssistant, setAiAssistant] = useState(initial.aiAssistant);
  const [maintenance, setMaintenance] = useState(initial.maintenance);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setSaved(false);
    setError(null);
    try {
      await platformService.updateSettings({
        name: name.trim(),
        domain: domain.trim(),
        supportEmail: supportEmail.trim(),
        trialDays: Math.floor(Number(trialDays)),
        currency,
        selfSignup,
        aiAssistant,
        maintenance,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Container className="py-6">
      <PageHeader
        title="Paramètres plateforme"
        description="Configuration globale d'ALTIORA-PREST : identité, facturation et fonctionnalités."
      />

      {error && (
        <Alert variant="danger" className="mt-6">
          {error}
        </Alert>
      )}
      {saved && (
        <Alert variant="success" className="mt-6">
          Les paramètres de la plateforme ont été enregistrés.
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-6 max-w-4xl">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Identité de la plateforme</CardTitle>
              <CardDescription>
                Ces informations sont affichées sur les écrans de connexion et les emails.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Nom du SaaS"
                name="platformName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                leftIcon={<Building2 className="h-4 w-4" />}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Domaine principal"
                  name="domain"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  leftIcon={<Globe2 className="h-4 w-4" />}
                />
                <Input
                  label="Email support"
                  name="supportEmail"
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  leftIcon={<Mail className="h-4 w-4" />}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Facturation & essais</CardTitle>
              <CardDescription>
                Valeurs appliquées par défaut aux nouvelles organisations.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Durée d'essai (jours)"
                name="trialDays"
                type="number"
                min={0}
                value={trialDays}
                onChange={(e) => setTrialDays(e.target.value)}
              />
              <Select
                label="Devise de facturation"
                name="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                options={[
                  { value: 'MGA', label: 'Ariary malgache (Ar)' },
                  { value: 'EUR', label: 'Euro (€)' },
                  { value: 'USD', label: 'Dollar américain ($)' },
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-muted-foreground" />
                Plans & tarifs
              </CardTitle>
              <CardDescription>
                Tarifs mensuels affichés aux organisations, en ariary malgache.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {PLAN_ORDER.map((plan) => (
                <div
                  key={plan}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">{PLAN_LABELS[plan]}</p>
                    <p className="text-xs text-muted-foreground">{PLAN_SEATS[plan]}</p>
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    {formatMGA(PLAN_PRICES_EUR[plan])}
                    <span className="text-xs font-normal text-muted-foreground"> / mois</span>
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Fonctionnalités</CardTitle>
              <CardDescription>Activez ou désactivez les modules de la plateforme.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Inscription libre</p>
                  <p className="text-xs text-muted-foreground">
                    Permettre aux entreprises de créer un compte sans validation.
                  </p>
                </div>
                <Switch aria-label="Inscription libre" checked={selfSignup} onChange={(e) => setSelfSignup(e.target.checked)} />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Assistant IA</p>
                  <p className="text-xs text-muted-foreground">
                    Activer l'assistant IA pour toutes les organisations abonnées.
                  </p>
                </div>
                <Switch aria-label="Assistant IA" checked={aiAssistant} onChange={(e) => setAiAssistant(e.target.checked)} />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-danger/30 bg-danger/5 p-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Mode maintenance</p>
                  <p className="text-xs text-muted-foreground">
                    Bloquer temporairement l'accès à la plateforme.
                  </p>
                </div>
                <Switch aria-label="Mode maintenance" checked={maintenance} onChange={(e) => setMaintenance(e.target.checked)} />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" />}>
              Enregistrer les paramètres
            </Button>
          </div>
        </div>

      </form>
    </Container>
  );
}
