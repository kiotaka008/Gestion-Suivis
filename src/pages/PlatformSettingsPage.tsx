import { useState, type FormEvent } from 'react';
import { Building2, Globe2, Mail, ShieldCheck, Sparkles, Save, Receipt, History } from 'lucide-react';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Switch } from '../components/ui/Switch';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { APP_DOMAIN, APP_NAME, APP_SUPPORT_EMAIL } from '../constants/brand';
import { formatMGA, PLAN_LABELS, PLAN_PRICES_EUR } from '../utils/currency';

const PLAN_ORDER = ['starter', 'pro', 'enterprise'] as const;

const PLAN_SEATS: Record<string, string> = {
  starter: 'Jusqu’à 5 utilisateurs',
  pro: 'Jusqu’à 30 utilisateurs',
  enterprise: 'Utilisateurs illimités',
};

const AUDIT_LOG = [
  { action: 'Connexion administrateur', detail: 'Nadia Rakoto · owner@altiora-prest.com', time: 'Il y a 12 min' },
  { action: 'Organisation créée', detail: 'Horizon Conseil · essai Pro', time: 'Il y a 2 h' },
  { action: 'Plan modifié', detail: 'Nova Industries · Enterprise', time: 'Hier' },
  { action: 'Facture réglée', detail: 'INV-2026-112 · 6 450 000 Ar', time: 'Il y a 2 jours' },
];

export function PlatformSettingsPage() {
  const [name, setName] = useState(APP_NAME);
  const [domain, setDomain] = useState(APP_DOMAIN);
  const [supportEmail, setSupportEmail] = useState(APP_SUPPORT_EMAIL);
  const [trialDays, setTrialDays] = useState('14');
  const [currency, setCurrency] = useState('MGA');
  const [selfSignup, setSelfSignup] = useState(true);
  const [aiAssistant, setAiAssistant] = useState(true);
  const [maintenance, setMaintenance] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setSaved(false);
    await new Promise((resolve) => setTimeout(resolve, 500));
    setIsSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <Container className="py-6">
      <PageHeader
        title="Paramètres plateforme"
        description="Configuration globale d'ALTIORA-PREST : identité, facturation et fonctionnalités."
      />

      {saved && (
        <Alert variant="success" className="mt-6">
          Les paramètres de la plateforme ont été enregistrés.
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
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
                <Switch checked={selfSignup} onChange={(e) => setSelfSignup(e.target.checked)} />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Assistant IA</p>
                  <p className="text-xs text-muted-foreground">
                    Activer l'assistant IA pour toutes les organisations abonnées.
                  </p>
                </div>
                <Switch checked={aiAssistant} onChange={(e) => setAiAssistant(e.target.checked)} />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-lg border border-danger/30 bg-danger/5 p-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Mode maintenance</p>
                  <p className="text-xs text-muted-foreground">
                    Bloquer temporairement l'accès à la plateforme.
                  </p>
                </div>
                <Switch checked={maintenance} onChange={(e) => setMaintenance(e.target.checked)} />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" />}>
              Enregistrer les paramètres
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>État de la plateforme</CardTitle>
              <CardDescription>Informations de déploiement.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Version</span>
                <Badge variant="muted">v2.4.0</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Environnement</span>
                <Badge variant="success">Production</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Région</span>
                <span className="font-medium text-foreground">EU-West</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Dernier déploiement</span>
                <span className="font-medium text-foreground">Aujourd'hui</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sécurité</CardTitle>
              <CardDescription>Bonnes pratiques activées.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-success" />
                Authentification à deux facteurs obligatoire
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-success" />
                Chiffrement des données au repos
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                Journal d'audit activé
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5 text-muted-foreground" />
                Journal d'audit
              </CardTitle>
              <CardDescription>Dernières actions sur la plateforme.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {AUDIT_LOG.map((entry) => (
                <div key={entry.action} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{entry.action}</p>
                    <p className="truncate text-xs text-muted-foreground">{entry.detail}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{entry.time}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </form>
    </Container>
  );
}
