import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  ArrowRight,
  Shield,
  Building2,
  UserRound,
  Crown,
  Sparkles,
} from 'lucide-react';
import { Input } from '../components/ui/Input';
import { Checkbox } from '../components/ui/Checkbox';
import { Alert } from '../components/ui/Alert';
import { Spinner } from '../components/ui/Spinner';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../constants/routes';
import { APP_NAME } from '../constants/brand';
import { ApiError } from '../services/ApiError';
import { demoAccounts } from '../mocks/demoAccounts';
import { getHomeRoute } from '../utils/permissions';
import arriere from '../assets/arriere.png';

interface LocationState {
  from?: { pathname: string };
}

const DEMO_ICONS = {
  super_admin: Crown,
  admin: Building2,
  member: UserRound,
} as const;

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

export function LoginPage() {
  const { login, loginAsDemo, isAuthenticated, isLoading, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a1a]">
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
      const loggedUser = await login({ email: email.trim(), password, remember });
      navigate(getHomeRoute(loggedUser.role), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue.');
    } finally {
      setIsSubmitting(false);
      setPassword('');
    }
  };

  const onDemoLogin = async (demoEmail: string) => {
    setError(null);
    setDemoLoading(demoEmail);
    try {
      const loggedUser = await loginAsDemo(demoEmail);
      navigate(getHomeRoute(loggedUser.role), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Connexion de démonstration impossible.');
    } finally {
      setDemoLoading(null);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#0a0a1a]">
      {/* COLONNE GAUCHE */}
      <div className="relative hidden flex-1 lg:block">
        <img src={arriere} alt="" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" aria-hidden="true" />

        <div className="relative z-10 flex h-full flex-col justify-between p-10">
          <div className="flex items-center gap-10">
            <BrandLogo size="md" />
            <div className="hidden items-center gap-2 text-sm text-white/70 xl:flex">
              <span>Planifier</span>
              <span className="text-white/30">·</span>
              <span>Collaborer</span>
              <span className="text-white/30">·</span>
              <span>Piloter</span>
            </div>
          </div>

          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              Plateforme SaaS multi-organisations
            </span>
            <h1 className="mt-5 text-5xl font-bold leading-[1.1] tracking-tight text-white xl:text-6xl">
              Une meilleure façon<br />
              de gérer <span className="bg-gradient-to-r from-indigo-300 to-sky-300 bg-clip-text text-transparent">vos projets</span>.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
              Centralisez vos projets, vos activités et vos équipes dans un espace
              sécurisé, pensé pour les organisations qui grandissent.
            </p>

            <div className="mt-10 flex flex-wrap gap-8">
              <FeatureChip
                icon={
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />
                  </svg>
                }
                title="Plus de"
                subtitle="productivité"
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
                subtitle="alignée"
              />
              <FeatureChip
                icon={
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                }
                title="Des données"
                subtitle="protégées"
              />
            </div>
          </div>

          <div className="text-xs text-white/50">
            © {new Date().getFullYear()} {APP_NAME} — Tous droits réservés.
          </div>
        </div>
      </div>

      {/* COLONNE DROITE */}
      <div className="flex w-full items-start justify-center overflow-y-auto bg-[#f5f5fa] p-6 py-10 lg:w-[600px] lg:items-center lg:p-10 dark:bg-slate-950">
        <div className="relative w-full max-w-md">
          <div className="absolute -left-3 top-0 h-16 w-1.5 rounded-full bg-gradient-to-b from-indigo-500 to-purple-500" />

          <div className="relative rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/50 dark:bg-slate-900 dark:shadow-slate-900/50">
            <div className="absolute right-3 top-3">
              <ThemeToggle />
            </div>

            <BrandLogo variant="onLight" size="sm" className="mb-6 lg:hidden" />

            <div className="mb-6 hidden h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-blue-600 shadow-lg shadow-indigo-500/30 lg:flex">
              <Shield className="h-6 w-6 text-white" />
            </div>

            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Connexion</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Accédez à votre espace de travail {APP_NAME}.
            </p>

            {error && (
              <Alert variant="danger" className="mt-4">
                {error}
              </Alert>
            )}

            <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
              <Input
                label="Email professionnel"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="vous@entreprise.com"
                leftIcon={<Mail className="h-4 w-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                required
              />

              <div className="flex items-center justify-between">
                <Checkbox
                  label="Se souvenir de moi"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <Link
                  to={ROUTES.FORGOT_PASSWORD}
                  className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Mot de passe oublié ?
                </Link>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-500 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-600 hover:to-blue-700 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Spinner size="sm" className="text-white" />
                ) : (
                  <>
                    <ArrowRight className="h-4 w-4" />
                    Se connecter
                  </>
                )}
              </button>
            </form>

            <div className="mt-7 rounded-xl border border-dashed border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700 dark:bg-slate-800/40">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Accès de démonstration
                </p>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  Sans backend
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {demoAccounts.map((account) => {
                  const Icon = DEMO_ICONS[account.role as keyof typeof DEMO_ICONS] ?? UserRound;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => void onDemoLogin(account.email)}
                      disabled={demoLoading !== null || isSubmitting}
                      className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {demoLoading === account.email ? (
                          <Spinner size="sm" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {account.label}
                        </span>
                        <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                          {account.description}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              Pas encore de compte ?{' '}
              <Link to={ROUTES.REGISTER} className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                Créer mon organisation
              </Link>
            </p>

            <div className="mt-5 flex items-start justify-center gap-2 text-center text-xs text-slate-400">
              <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                En vous connectant, vous acceptez nos conditions d'utilisation et notre politique de confidentialité.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
