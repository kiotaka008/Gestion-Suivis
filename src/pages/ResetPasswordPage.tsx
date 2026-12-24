
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { ROUTES } from '../constants/routes';
import { APP_NAME } from '../constants/brand';
import { authService } from '../services/authService';
import { messageErreur } from '../hooks/useChargement';
import arriere from '../assets/arriere.png';

export function ResetPasswordPage() {
  // Jeton dans le fragment (#token=…) : il n'est jamais transmis au serveur web ni au Referer.
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Conserve le fragment jusqu'au succès pour permettre l'actualisation et une nouvelle tentative.
  // Aucun stockage persistant : le serveur reste responsable de l'expiration et de l'usage unique.

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirmation) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    setIsSending(true);
    try {
      await authService.resetPassword(token, password);
      // Le jeton n'est plus utile après confirmation du serveur.
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
      setDone(true);
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-[#0a0a1a]">
      {/* COLONNE GAUCHE */}
      <div className="relative hidden flex-1 lg:block">
        <img
          src={arriere}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          aria-hidden="true"
        />

        <div
          className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 flex h-full flex-col justify-between p-10">
          <BrandLogo />

          <div className="max-w-xl">
            <h1 className="text-5xl font-bold leading-[1.1] tracking-tight text-white xl:text-6xl">
              Retrouvez l'accès à votre espace de travail.
            </h1>

            <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
              La sécurité de votre compte et de vos projets reste notre priorité.
            </p>
          </div>

          <div className="text-xs text-white/50">
            © {new Date().getFullYear()} {APP_NAME} — Tous droits réservés.
          </div>
        </div>
      </div>

      {/* COLONNE DROITE */}
      <div className="flex w-full items-center justify-center bg-[#f5f5fa] p-6 lg:w-[560px] lg:p-12 dark:bg-slate-950">
        <div className="relative w-full max-w-md">
          <div className="absolute -left-3 top-0 h-16 w-1.5 rounded-full bg-gradient-to-b from-indigo-500 to-purple-500" />

          <div className="relative rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/50 dark:bg-slate-900 dark:shadow-slate-900/50">
            <div className="absolute right-3 top-3">
              <ThemeToggle />
            </div>

            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg shadow-indigo-500/30">
              <Lock className="h-6 w-6 text-white" />
            </div>

            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              Nouveau mot de passe
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Choisissez le mot de passe de votre compte (8 caractères minimum).
            </p>

            {error && (
              <Alert variant="danger" className="mt-5">
                {error}
              </Alert>
            )}
            {!token && !done && (
              <Alert variant="warning" className="mt-5">
                Ce lien est incomplet. Faites une nouvelle demande depuis « Mot de passe oublié ».
              </Alert>
            )}
            {done && (
              <Alert variant="success" className="mt-5">
                Votre mot de passe est enregistré. Vous pouvez vous connecter.
              </Alert>
            )}

            {token && !done && (
              <form onSubmit={onSubmit} className="mt-6 space-y-5">
                <Input
                  label="Nouveau mot de passe"
                  name="newPassword"
                  isPassword
                  autoComplete="new-password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Input
                  label="Confirmer le mot de passe"
                  name="confirmPassword"
                  isPassword
                  autoComplete="new-password"
                  leftIcon={<Lock className="h-4 w-4" />}
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  disabled={isSending}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-500 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-600 hover:to-blue-700 disabled:opacity-60"
                >
                  {isSending ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
                </button>
              </form>
            )}

            <div className="mt-6 flex items-start justify-center gap-2 text-center text-xs text-slate-400">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Ne partagez jamais vos informations de connexion avec une autre personne.
              </span>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
              <Link
                to={ROUTES.LOGIN}
                className="flex items-center justify-center gap-2 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <ArrowLeft className="h-4 w-4" />
                Retour à la connexion
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
