import { useMemo, useState } from 'react';
import { BookOpen, CircleHelp, Mail, Search, ShieldCheck, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { APP_SUPPORT_EMAIL } from '../constants/brand';
import { ROUTES } from '../constants/routes';
import { useAuth } from '../hooks/useAuth';
import { getHomeRoute } from '../utils/permissions';
import { Accordion, type AccordionItem } from '../components/ui/Accordion';
import { Container } from '../components/ui/Container';
import { PageHeader } from '../components/ui/PageHeader';
import { cn } from '../utils/cn';

interface HelpTopic extends AccordionItem {
  searchText: string;
}

interface HelpSection {
  id: string;
  title: string;
  description: string;
  icon: typeof BookOpen;
  topics: HelpTopic[];
}

const helpSections: HelpSection[] = [
  {
    id: 'account',
    title: 'Accès et compte',
    description: 'Connexion, invitation par e-mail et récupération de compte.',
    icon: ShieldCheck,
    topics: [
      {
        id: 'password',
        title: 'Comment réinitialiser mon mot de passe ?',
        searchText: 'mot de passe oublié réinitialiser email lien récupération',
        content: (
          <p>
            Depuis la connexion, ouvrez « Mot de passe oublié ? » ou{' '}
            <Link to={ROUTES.FORGOT_PASSWORD} className="font-medium text-secondary hover:underline">
              accédez directement à la réinitialisation
            </Link>{' '}
            et suivez le lien reçu par e-mail (valable 30 minutes).
            Vérifiez aussi vos courriers indésirables. Si le message n’arrive pas, contactez le
            responsable de votre organisation ou le support.
          </p>
        ),
      },
      {
        id: 'register',
        title: 'Je ne peux pas créer de compte. Que faire ?',
        searchText: 'créer compte inscription accès invitation organisation mot de passe',
        content: (
          <p>
            Lorsque vous êtes invité par un administrateur, vous recevez un e-mail d’invitation
            pour choisir vous-même votre mot de passe (et accéder directement au projet assigné).
            Vous pouvez aussi consulter la{' '}
            <Link to={ROUTES.REGISTER} className="font-medium text-secondary hover:underline">
              page d’inscription
            </Link>{' '}
            si l’inscription libre est activée pour votre organisation.
          </p>
        ),
      },
      {
        id: 'organization',
        title: 'Quelle organisation choisir à la connexion ?',
        searchText: 'organisation entreprise espace choisir plusieurs compte',
        content: (
          <p>
            Si votre adresse est liée à plusieurs organisations, sélectionnez celle dont vous
            souhaitez consulter les projets. Vos données restent strictement séparées par organisation.
          </p>
        ),
      },
    ],
  },
  {
    id: 'workspace',
    title: 'Espace client',
    description: 'Projets, activités, équipe, alertes IA et suivi du travail.',
    icon: Users,
    topics: [
      {
        id: 'projects',
        title: 'Comment retrouver un projet ou une activité ?',
        searchText: 'recherche projet activité filtre rechercher mobile',
        content: (
          <p>
            Utilisez la recherche dans l’en-tête ou les filtres des pages Projets et Activités.
            Sur téléphone, ouvrez la recherche avec l’icône loupe.
          </p>
        ),
      },
      {
        id: 'roles',
        title: 'Pourquoi certaines pages ne sont-elles pas visibles ?',
        searchText: 'rôle autorisation accès pages équipe rapports facturation',
        content: (
          <p>
            Les pages disponibles dépendent de votre rôle. Les membres voient leur espace et leurs
            tâches ; la gestion d’équipe et les rapports sont réservés aux responsables et
            administrateurs. Contactez l’administrateur de votre organisation pour une modification
            d’accès.
          </p>
        ),
      },
      {
        id: 'assistant',
        title: 'Comment fonctionnent l’assistant et les alertes IA ?',
        searchText: 'assistant ia alerte retard risque email indisponible erreur connexion configuration',
        content: (
          <p>
            L’assistant IA peut analyser les risques d’un projet, générer des rapports et alerter
            automatiquement les responsables par notification et par e-mail lorsqu’un projet est en
            retard ou approche de son échéance. S’il est désactivé ou temporairement indisponible,
            réessayez plus tard ou signalez le problème à votre administrateur.
          </p>
        ),
      },
    ],
  },
  {
    id: 'platform',
    title: 'Console éditeur',
    description: 'Administration globale réservée aux comptes éditeur.',
    icon: BookOpen,
    topics: [
      {
        id: 'platform-scope',
        title: 'À quoi sert la console éditeur ?',
        searchText: 'console éditeur super administrateur organisations utilisateurs abonnements',
        content: (
          <p>
            Elle permet aux comptes éditeur autorisés de suivre les organisations, les abonnements
            et les comptes de la plateforme. Elle est distincte de l’espace de travail d’une
            organisation.
          </p>
        ),
      },
      {
        id: 'unavailable',
        title: 'Quelles fonctions ne sont pas encore disponibles ?',
        searchText: 'intégrations double authentification 2fa partage fichiers paiement en ligne',
        content: (
          <p>
            Les intégrations externes, la double authentification, le partage de fichiers et le
            paiement en ligne ne sont pas encore disponibles dans cette version.
          </p>
        ),
      },
    ],
  },
];

export function HelpPage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const { user } = useAuth();
  const homeRoute = user ? getHomeRoute(user.role) : ROUTES.LOGIN;
  const normalizedQuery = query.trim().toLocaleLowerCase('fr');

  const visibleSections = useMemo(
    () =>
      helpSections
        .filter((section) => activeCategory === 'all' || section.id === activeCategory)
        .map((section) => ({
          ...section,
          topics: section.topics.filter((topic) =>
            `${section.title} ${topic.title} ${topic.searchText}`.toLocaleLowerCase('fr').includes(normalizedQuery)
          ),
        }))
        .filter((section) => section.topics.length > 0),
    [activeCategory, normalizedQuery]
  );

  const totalResults = visibleSections.reduce((sum, s) => sum + s.topics.length, 0);

  return (
    <div className="min-h-full bg-background py-6 sm:py-10">
      <Container className="max-w-4xl">
        <PageHeader
          title="Centre d’aide"
          description="Des réponses claires pour accéder au service, gérer vos projets et suivre les alertes."
          actions={
            <Link
              to={homeRoute}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              {user ? 'Retour à mon espace' : 'Connexion'}
            </Link>
          }
        />

        <section
          className="mt-6 rounded-xl border border-border bg-surface p-5 shadow-xs sm:p-6"
          aria-label="Recherche dans l'aide"
        >
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="help-search" className="mb-2 block text-sm font-semibold text-foreground">
                Que recherchez-vous ?
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
                <input
                  id="help-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Ex. mot de passe, invitation, projet, alerte IA…"
                  className="h-11 w-full rounded-lg border border-border bg-background pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground transition-shadow focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/25"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Effacer la recherche"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer par catégorie">
              {[
                { id: 'all', label: 'Tous les sujets' },
                ...helpSections.map((s) => ({ id: s.id, label: s.title })),
              ].map((chip) => {
                const isActive = activeCategory === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setActiveCategory(chip.id)}
                    aria-pressed={isActive}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'border border-border bg-background text-muted-foreground hover:border-secondary/40 hover:bg-muted hover:text-foreground'
                    )}
                  >
                    {chip.label}
                  </button>
                );
              })}
              {normalizedQuery && (
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                  {totalResults} résultat{totalResults > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
        </section>

        <div className="mt-8 space-y-8">
          {visibleSections.length > 0 ? (
            visibleSections.map((section) => {
              const Icon = section.icon;
              return (
                <section key={section.id} aria-labelledby={`help-${section.id}`}>
                  <div className="mb-3 flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-secondary ring-1 ring-secondary/15">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 id={`help-${section.id}`} className="font-semibold tracking-tight text-foreground">
                        {section.title}
                      </h2>
                      <p className="mt-0.5 text-sm text-muted-foreground">{section.description}</p>
                    </div>
                  </div>
                  <Accordion
                    items={section.topics.map((item) => ({
                      id: item.id,
                      title: item.title,
                      content: item.content,
                    }))}
                  />
                </section>
              );
            })
          ) : (
            <div className="rounded-xl border border-border bg-surface p-8 text-center shadow-xs">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-secondary">
                <CircleHelp className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-3 font-semibold text-foreground">Aucun sujet trouvé</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Essayez un autre mot-clé ou réinitialisez les filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveCategory('all');
                }}
                className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                Afficher tous les sujets
              </button>
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-4 rounded-xl border border-secondary/20 bg-muted/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold tracking-tight text-foreground">Vous n’avez pas trouvé votre réponse ?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Écrivez au support en précisant votre organisation et la page concernée.
            </p>
          </div>
          <a
            href={`mailto:${APP_SUPPORT_EMAIL}`}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-brand-gold-hover bg-brand-gold px-4 text-sm font-medium text-brand-navy shadow-xs transition-colors hover:bg-brand-gold-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Contacter le support
          </a>
        </div>
      </Container>
    </div>
  );
}
