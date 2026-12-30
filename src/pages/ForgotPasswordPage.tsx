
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
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSent(false);
    setIsSending(true);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(messageErreur(err));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-brand-navy">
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
      <div className="flex w-full items-center justify-center bg-background p-5 sm:p-8 lg:w-[560px] lg:p-12">
        <div className="relative w-full max-w-md">
          <div className="absolute -left-3 top-0 h-16 w-1.5 rounded-full bg-brand-blue" />

          <div className="relative rounded-2xl bg-surface p-6 shadow-xl shadow-brand-navy/5 ring-1 ring-border sm:p-8">
            <div className="absolute right-3 top-3">
              <ThemeToggle />
            </div>

            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-blue/20 text-brand-navy dark:text-brand-blue">
              <Mail className="h-6 w-6" />
            </div>

            <h2 className="text-3xl font-bold tracking-tight text-foreground">
              Mot de passe oublié ?
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Saisissez l'adresse e-mail de votre compte : vous recevrez un lien,
              valable 30 minutes, pour choisir un nouveau mot de passe.
            </p>

            {error && (
              <Alert variant="danger" className="mt-5">
                {error}
              </Alert>
            )}
            {sent && (
              <Alert variant="success" className="mt-5">
                Si un compte correspond à cette adresse, la demande d'envoi a été prise en compte. Vérifiez vos
                courriers indésirables. Si aucun message n'arrive, l'administrateur peut vérifier les journaux
                du serveur.
              </Alert>
            )}

            <form onSubmit={onSubmit} className="mt-6 space-y-5">
              <Input
                label="Adresse e-mail"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="vous@email.com"
                leftIcon={<Mail className="h-4 w-4" />}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setSent(false);
                }}
                required
              />

              <button
                type="submit"
                disabled={isSending}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-brand-gold-hover bg-brand-gold text-sm font-semibold text-brand-navy shadow-md shadow-brand-navy/15 transition-colors hover:bg-brand-gold-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSending ? 'Envoi…' : 'Recevoir le lien'}
              </button>
            </form>

            <div className="mt-6 flex items-start justify-center gap-2 text-center text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Ne partagez jamais vos informations de connexion avec une autre personne.
              </span>
            </div>

            <div className="mt-6 border-t border-border pt-5">
              <Link
                to={ROUTES.LOGIN}
                className="flex items-center justify-center gap-2 text-sm font-semibold text-primary hover:underline"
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
