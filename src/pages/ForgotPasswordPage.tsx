
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { Input } from '../components/ui/Input';
import { Alert } from '../components/ui/Alert';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { BrandLogo } from '../components/brand/BrandLogo';
import { ROUTES } from '../constants/routes';
import { APP_NAME } from '../constants/brand';
import { authService } from '../services/authService';
import { messageErreur } from '../hooks/useChargement';
import arriere from '../assets/arriere.png';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [step, setStep] = useState<'email' | 'code' | 'password' | 'done'>('email');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const requestCode = async () => {
    setError(null);
    setIsBusy(true);
    try {
      await authService.forgotPassword(email.trim());
      setCode('');
      setStep('code');
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsBusy(false);
    }
  };

  const onRequest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await requestCode();
  };

  const onVerify = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsBusy(true);
    try {
      const result = await authService.verifyResetCode(email.trim(), code);
      setResetToken(result.resetToken);
      setStep('password');
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsBusy(false);
    }
  };

  const onReset = async (e: FormEvent<HTMLFormElement>) => {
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
    setIsBusy(true);
    try {
      await authService.completePasswordReset(resetToken, password);
      setResetToken('');
      setPassword('');
      setConfirmation('');
      setStep('done');
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsBusy(false);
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
              <Mail className="h-6 w-6 text-white" />
            </div>

            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              {step === 'email' && 'Mot de passe oublié ?'}
              {step === 'code' && 'Vérifiez votre adresse e-mail'}
              {step === 'password' && 'Nouveau mot de passe'}
              {step === 'done' && 'Mot de passe modifié'}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {step === 'email' && "Saisissez l'adresse e-mail associée à votre compte."}
              {step === 'code' && "Si un compte correspond à cette adresse, un code de vérification a été envoyé. Il expire dans 15 minutes."}
              {step === 'password' && 'Choisissez un nouveau mot de passe pour votre compte.'}
              {step === 'done' && 'Votre mot de passe a été modifié. Vous pouvez vous connecter avec le nouveau.'}
            </p>

            {error && (
              <Alert variant="danger" className="mt-5">
                {error}
              </Alert>
            )}
            {step === 'code' && (
              <Alert variant="success" className="mt-5">
                Cette demande a été prise en compte. Si un compte existe, utilisez le code reçu par e-mail.
              </Alert>
            )}
            {step === 'done' && (
              <Alert variant="success" className="mt-5">
                Votre mot de passe est enregistré. Vous pouvez maintenant vous connecter.
              </Alert>
            )}

            {step === 'email' && (
              <form onSubmit={onRequest} className="mt-6 space-y-5">
                <Input
                  label="Adresse e-mail"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="vous@email.com"
                  leftIcon={<Mail className="h-4 w-4" />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-500 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-600 hover:to-blue-700 disabled:opacity-60"
                >
                  {isBusy ? 'Envoi…' : 'Recevoir un code'}
                </button>
              </form>
            )}

            {step === 'code' && (
              <form onSubmit={onVerify} className="mt-6 space-y-5">
                <Input
                  label="Code de vérification"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
                <button
                  type="submit"
                  disabled={isBusy || code.length !== 6}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-500 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-600 hover:to-blue-700 disabled:opacity-60"
                >
                  {isBusy ? 'Vérification…' : 'Vérifier le code'}
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={requestCode}
                  className="w-full text-sm font-semibold text-indigo-600 hover:underline disabled:opacity-60 dark:text-indigo-400"
                >
                  Renvoyer un code
                </button>
              </form>
            )}

            {step === 'password' && (
              <form onSubmit={onReset} className="mt-6 space-y-5">
                <Input
                  label="Nouveau mot de passe"
                  name="newPassword"
                  isPassword
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Input
                  label="Confirmer le mot de passe"
                  name="confirmPassword"
                  isPassword
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-500 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition-all hover:from-indigo-600 hover:to-blue-700 disabled:opacity-60"
                >
                  {isBusy ? 'Enregistrement…' : 'Enregistrer le mot de passe'}
                </button>
              </form>
            )}

            {step !== 'done' && (
              <div className="mt-6 flex items-start justify-center gap-2 text-center text-xs text-slate-400">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>Ne partagez jamais vos informations de connexion avec une autre personne.</span>
              </div>
            )}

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
