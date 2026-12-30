import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight, ShieldCheck, Building2, Zap, UsersRound } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Checkbox } from '../components/ui/Checkbox';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import { ApiError } from '../services/ApiError';
import { APP_NAME } from '../constants/brand';
import { getHomeRoute } from '../utils/permissions';
import './LoginPage.css';

interface LocationState {
  from?: { pathname: string };
}

interface OrganisationProposee {
  slug: string;
  name: string;
}

function FeatureChip({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="login-page__feature">
      <div className="login-page__feature-icon">
        {icon}
      </div>
      <div className="login-page__feature-copy">
        <span>{title}</span>
        <span>{subtitle}</span>
      </div>
    </div>
  );
}

function LoginBackdrop() {
  return (
    <div className="login-page__backdrop" aria-hidden="true">
      <div className="login-page__image" />
      <div className="login-page__tint" />
      <div className="login-page__wash" />
      <div className="login-page__veil" />
      <div className="login-page__halo login-page__halo--left" />
      <div className="login-page__halo login-page__halo--right" />
    </div>
  );
}

/** Liste `organizations` de la réponse 422 de connexion (vide si absente ou mal formée). */
function organisationsProposees(corps: unknown): OrganisationProposee[] {
  const liste = (corps as { organizations?: unknown } | null | undefined)?.organizations;
  if (!Array.isArray(liste)) return [];
  return liste.filter(
    (o): o is OrganisationProposee =>
      !!o && typeof (o as OrganisationProposee).slug === 'string' && typeof (o as OrganisationProposee).name === 'string'
  );
}

export function LoginPage() {
  const { login, isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();
  const state = location.state as LocationState | null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Affiché seulement si l'email existe dans plusieurs organisations (réponse 422 sur « organization »).
  const [organization, setOrganization] = useState('');
  const [needsOrganization, setNeedsOrganization] = useState(false);
  // Organisations du compte, fournies par le backend après vérification du mot de passe.
  const [organizationChoices, setOrganizationChoices] = useState<OrganisationProposee[]>([]);

  /** Renvoie vrai si l'erreur demande de choisir une organisation. */
  const gererErreur = (err: unknown): boolean => {
    const choixRequis = err instanceof ApiError && !!err.validation?.some((v) => v.field === 'organization');
    if (choixRequis) {
      setNeedsOrganization(true);
      const choix = organisationsProposees(err.raw);
      setOrganizationChoices(choix);
      if (choix.length > 0 && !choix.some((o) => o.slug === organization)) {
        setOrganization('');
      }
    }
    setError(err instanceof ApiError ? err.message : 'Une erreur est survenue.');
    return choixRequis;
  };

  if (isLoading) {
    return (
      <div className="login-page login-page--loading">
        <LoginBackdrop />
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={state?.from?.pathname ?? getHomeRoute(user?.role)} replace />;
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password, organization: organization.trim() || undefined, remember });
    } catch (err) {
      // Choix d'organisation : le mot de passe est conservé pour ne pas avoir à le retaper.
      if (!gererErreur(err)) setPassword('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <LoginBackdrop />

      <div className="login-page__layout">
        <aside aria-labelledby="login-heading" className="login-page__card">
          <div className="login-page__theme-toggle">
            <ThemeToggle />
          </div>

          <div className="login-page__card-icon" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1.5" />
              <rect x="14" y="3" width="7" height="7" rx="1.5" />
              <rect x="3" y="14" width="7" height="7" rx="1.5" />
              <rect x="14" y="14" width="7" height="7" rx="1.5" />
            </svg>
          </div>

          <h2 id="login-heading" className="login-page__card-title">Connexion</h2>
          <p className="login-page__card-subtitle">Accédez à votre espace de travail.</p>

          {error && (
            <Alert variant="danger" className="login-page__error">
              {error}
            </Alert>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="vous@email.com"
              leftIcon={<Mail className="h-4 w-4" />}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="login-page__field"
              required
            />

            <Input
              label="Mot de passe"
              name="password"
              isPassword
              autoComplete="current-password"
              placeholder="••••••••••••"
              leftIcon={<Lock className="h-4 w-4" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="login-page__field"
              required
            />

            {needsOrganization && organizationChoices.length > 0 && (
              <Select
                label="Organisation"
                name="organization"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                required
                className="login-page__field"
                options={[
                  { value: '', label: 'Choisissez votre organisation' },
                  ...organizationChoices.map((o) => ({ value: o.slug, label: o.name })),
                ]}
              />
            )}
            {needsOrganization && organizationChoices.length === 0 && (
              <Input
                label="Organisation"
                name="organization"
                placeholder="ex. demo-corp"
                leftIcon={<Building2 className="h-4 w-4" />}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="login-page__field"
                required
              />
            )}
            {needsOrganization && (
              <p className="login-page__organization-note">
                {organizationChoices.length > 0
                  ? 'Ce compte existe dans plusieurs organisations : choisissez la vôtre.'
                  : "Ce compte existe dans plusieurs organisations : indiquez l'identifiant de la vôtre."}
              </p>
            )}

            <div className="login-page__form-options">
              <Checkbox
                label="Se souvenir de moi"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="login-page__remember"
              />
              <Link
                to={ROUTES.FORGOT_PASSWORD}
                className="login-page__link"
              >
                Mot de passe oublié ?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="login-page__submit"
            >
              {isSubmitting ? (
              <Spinner size="sm" className="text-brand-navy" />
              ) : (
                <>
                  <ArrowRight className="h-4 w-4" />
                  Se connecter
                </>
              )}
            </button>
          </form>

          <p className="login-page__register">
            Pas encore de compte ?{' '}
            <Link to={ROUTES.REGISTER} className="login-page__link">
              Créer un compte
            </Link>
          </p>

          <p className="login-page__terms">
            En vous connectant, vous acceptez nos conditions d’utilisation et notre politique de confidentialité.
          </p>

          <div className="login-page__help">
            <Link to={ROUTES.HELP} className="login-page__link">
              Centre d’aide
            </Link>
            <span aria-hidden="true">·</span>
            <span>Accès réservé aux utilisateurs autorisés</span>
          </div>
        </aside>

        <main className="login-page__brand">
          <header className="login-page__header">
            <Link to={ROUTES.LOGIN} className="login-page__wordmark" aria-label={APP_NAME}>
              <BrandLogo variant="onDark" size="lg" />
            </Link>
            <nav aria-label="Fonctionnalités" className="login-page__nav">
              <span>Planifier</span>
              <span aria-hidden="true">·</span>
              <span>Collaborer</span>
              <span aria-hidden="true">·</span>
              <span>Réussir</span>
            </nav>
          </header>

          <section className="login-page__story" aria-label="La plateforme ALTIORA-PREST">
            <h1>
              Une meilleure façon<br />
              de gérer <span>vos projets.</span>
            </h1>
            <p>Centralisez vos projets, vos activités et vos équipes dans une seule plateforme.</p>

            <div className="login-page__features">
              <FeatureChip
                icon={<Zap className="h-[18px] w-[18px]" aria-hidden="true" />}
                title="Plus de"
                subtitle="productivité"
              />
              <FeatureChip
                icon={<UsersRound className="h-[18px] w-[18px]" aria-hidden="true" />}
                title="Une équipe"
                subtitle="soudée"
              />
              <FeatureChip
                icon={<ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" />}
                title="Des projets"
                subtitle="réussis"
              />
            </div>
          </section>

          <p className="login-page__copyright">
            © {new Date().getFullYear()} {APP_NAME} — Tous droits réservés.
          </p>
        </main>
      </div>
    </div>
  );
}
