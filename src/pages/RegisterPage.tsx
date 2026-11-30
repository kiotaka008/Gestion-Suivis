import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, User as UserIcon, ArrowRight, Shield, Building2 } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { Checkbox } from '../components/ui/Checkbox';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import { ApiError } from '../services/ApiError';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { authService, type AuthConfig } from '../services/authService';
import { BrandLogo } from '../components/brand/BrandLogo';
import { APP_NAME } from '../constants/brand';
import { getHomeRoute } from '../utils/permissions';
import arriere from '../assets/arriere.png';

function FeatureChip({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-400/40 bg-indigo-500/20 text-white backdrop-blur-sm">
        {icon}
      </div>
      <div className="flex flex-col leading-tight">
        <span className="text-sm font-semibold text-white">{title}</span>
        <span className="text-sm font-semibold text-white">{subtitle}</span>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { isAuthenticated, isLoading, login, loginWithGoogle, user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Identifiant (slug) de l'organisation à rejoindre, fourni par celle-ci (ex. demo-corp).
  const [organization, setOrganization] = useState('');

  // Créer l'espace de son entreprise, ou rejoindre une organisation existante, selon ce qui est ouvert.
  const [company, setCompany] = useState('');
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [config, setConfig] = useState<AuthConfig | null>(null);
  useEffect(() => {
    let annule = false;
    authService
      .config()
      .then((c) => {
        if (annule) return;
        setConfig(c);
        if (!c.companySignupEnabled && c.registrationEnabled) setMode('join');
      })
      .catch(() => {
        if (!annule) setError('Connexion au serveur impossible. Vérifiez que le backend est démarré.');
      });
    return () => {
      annule = true;
    };
  }, []);
  const ferme = !!config && !config.companySignupEnabled && !config.registrationEnabled;

  const gererErreur = (err: unknown) => {
    setError(err instanceof ApiError ? err.message : 'Une erreur est survenue.');
  };

  // Inscription avec Google : le backend crée le compte si l'inscription libre est ouverte.
  const onGoogleCredential = async (credential: string) => {
    setError(null);
    try {
      await loginWithGoogle(credential, organization.trim() || undefined);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      gererErreur(err);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a1a]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getHomeRoute(user?.role)} replace />;
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!acceptTerms) {
      setError("Veuillez accepter les conditions d'utilisation.");
      return;
    }
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (mode === 'create' && !company.trim()) {
      setError("Indiquez le nom de l'entreprise.");
      return;
    }
    if (mode === 'join' && !organization.trim()) {
      setError("Indiquez l'organisation à rejoindre.");
      return;
    }
    setIsSubmitting(true);
    let identifiants = {
      email: email.trim(),
      password,
      organization: organization.trim() || undefined,
    };
    let inscrit = false;
    try {
      if (mode === 'create') {
        const cree = await authService.registerCompany({
          company: company.trim(),
          name: name.trim(),
          email: email.trim(),
          password,
        });
        identifiants = { ...identifiants, organization: cree.organization };
      } else {
        await authService.register({ name: name.trim(), ...identifiants });
      }
      inscrit = true;
      // Compte créé : connexion directe avec les mêmes identifiants.
      await login(identifiants);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      if (inscrit) {
        navigate(ROUTES.LOGIN, { replace: true });
      } else {
        gererErreur(err);
      }
    } finally {
      setIsSubmitting(false);
      setPassword('');
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#0a0a1a]">
      <div className="relative hidden flex-1 lg:block">
        <img src={arriere} alt="" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" aria-hidden="true" />

        <div className="relative z-10 flex h-full flex-col justify-between p-10">
          <div className="flex items-center gap-10">
            <BrandLogo />
            <div className="hidden items-center gap-2 text-sm text-white/70 xl:flex">
              <span>Planifier</span>
              <span className="text-white/30">·</span>
              <span>Collaborer</span>
              <span className="text-white/30">·</span>
              <span>Réussir</span>
            </div>
          </div>

          <div className="max-w-xl">
            <h1 className="text-5xl font-bold leading-[1.1] tracking-tight text-white xl:text-6xl">
              Lancez votre espace<br />
              <span className="bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent">entreprise</span>.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
              Créez votre organisation, invitez vos équipes et pilotez tous vos projets.
            </p>

            <div className="mt-10 flex flex-wrap gap-8">
              <FeatureChip
                icon={
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />
                  </svg>
                }
                title="Essai"
                subtitle="gratuit"
              />
              <FeatureChip
                icon={
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <circle cx="9" cy="7" r="3" />
                    <path d="M2 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
                    <circle cx="17" cy="8" r="2.5" />
                    <path d="M22 21v-1a4 4 0 0 0-3-3.87" />
                  </svg>
                }
                title="Une équipe"
                subtitle="soudée"
              />
              <FeatureChip
                icon={
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                }
                title="Accès"
                subtitle="par rôle"
              />
            </div>
          </div>

          <div className="text-xs text-white/50">
            © {new Date().getFullYear()} {APP_NAME}
          </div>
        </div>
      </div>

      <div className="flex w-full items-center justify-center bg-[#f5f5fa] p-6 lg:w-[560px] lg:p-12 dark:bg-slate-950">
        <div className="relative w-full max-w-md">
          <div className="absolute -left-3 top-0 h-16 w-1.5 rounded-full bg-gradient-to-b from-indigo-500 to-purple-500" />

          <div className="relative rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/50 dark:bg-slate-900 dark:shadow-slate-900/50">
            <div className="absolute right-3 top-3">
              <ThemeToggle />
            </div>

            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg shadow-indigo-500/30">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </div>

            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Créer un compte</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Commencez gratuitement, aucune carte requise.</p>

            {error && (
              <Alert variant="danger" className="mt-4">
                {error}
              </Alert>
            )}

            {ferme && (
              <Alert variant="warning" className="mt-4">
                L'inscription est fermée. Demandez un accès à l'administrateur de votre organisation.
              </Alert>
            )}

            {config?.companySignupEnabled && config.registrationEnabled && (
              <div className="mt-5 grid grid-cols-2 gap-2" role="group" aria-label="Type d'inscription">
                {(['create', 'join'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => setMode(m)}
                    className={
                      mode === m
                        ? 'rounded-lg border border-indigo-500 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                        : 'rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400'
                    }
                  >
                    {m === 'create' ? 'Créer mon entreprise' : 'Rejoindre une équipe'}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
              <Input
                label="Nom complet"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Marie Dupont"
                leftIcon={<UserIcon className="h-4 w-4" />}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="vous@email.com"
                leftIcon={<Mail className="h-4 w-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <Input
                label="Mot de passe"
                name="password"
                isPassword
                autoComplete="new-password"
                placeholder="Au moins 8 caractères"
                leftIcon={<Lock className="h-4 w-4" />}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              {mode === 'create' ? (
                <Input
                  label="Entreprise"
                  name="company"
                  autoComplete="organization"
                  placeholder="ex. Nova Industries"
                  leftIcon={<Building2 className="h-4 w-4" />}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  required
                />
              ) : (
                <>
                  <Input
                    label="Organisation"
                    name="organization"
                    placeholder="ex. demo-corp"
                    leftIcon={<Building2 className="h-4 w-4" />}
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    required
                  />
                  <p className="-mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Identifiant de l'organisation que vous rejoignez (communiqué par votre équipe).
                  </p>
                </>
              )}

              <Checkbox
                label="J'accepte les conditions d'utilisation"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
              />

              <button
                type="submit"
                disabled={isSubmitting || ferme}
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-500 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-600 hover:to-blue-700 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Spinner size="sm" className="text-white" />
                ) : (
                  <>
                    <ArrowRight className="h-4 w-4" />
                    Créer mon compte
                  </>
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">ou</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>

            <GoogleSignInButton onCredential={onGoogleCredential} onError={setError} />

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              Déjà un compte ?{' '}
              <Link to={ROUTES.LOGIN} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                Se connecter
              </Link>
            </p>

            <div className="mt-5 flex items-start justify-center gap-2 text-center text-xs text-slate-400">
              <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>Chaque organisation n'accède qu'à ses propres données.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}