# ALTIORA-PREST

Front-end d'une plateforme SaaS multi-organisations de gestion de projets, de suivi d'activités et de pilotage d'équipes.

> Interface React + TypeScript + Vite, pensée pour trois profils : l'éditeur de la plateforme, l'administrateur d'une entreprise cliente et les membres de son équipe.

La documentation complète (présentation, stacks, architecture, mode d'emploi détaillé par rôle) est disponible dans [DOCUMENTATION.txt](./DOCUMENTATION.txt).

## Démarrage

```bash
pnpm install
pnpm dev
```

L'application démarre par défaut sur `http://localhost:5173`.

## Comptes de démonstration

Aucun backend n'est nécessaire : les comptes ci-dessous fonctionnent hors ligne depuis la page de connexion.

| Profil | Email | Mot de passe | Accès |
| --- | --- | --- | --- |
| Super administrateur | `owner@altiora-prest.com` | `altiora2026` | Console éditeur : plateforme, organisations, abonnements, équipe, réglages |
| Administrateur client | `admin@acme.com` | `demo1234` | Espace entreprise : tableau de bord, projets, équipe, rapports, abonnement |
| Membre | `agathe@acme.com` | `demo1234` | Espace personnel : mes projets, mes tâches, assistant IA |

Des boutons d'accès rapide sont également disponibles sur la page de connexion.

## Rôles

- **Super administrateur** — équipe ALTIORA-PREST. Pilote les organisations clientes, les plans, la facturation et la santé de la plateforme.
- **Administrateur client** — propriétaire de l'espace d'une entreprise abonnée. Gère l'organisation, les membres, les projets et l'abonnement.
- **Manager** — responsable d'équipe côté client, avec accès aux projets, activités et rapports.
- **Membre** — collaborateur restreint à ses projets, ses tâches et ses notifications.

## Fonctionnalités

- Authentification par rôle avec session persistante (option « Se souvenir de moi »).
- Tarifs et facturation affichés en ariary malgache (MGA), avec un taux indicatif de 1 € = 5 000 Ar.
- Console éditeur : indicateurs SaaS, gestion multi-tenant, abonnements, factures et équipe plateforme.
- Espace client : projets, activités, équipe, rapports, assistant IA, facturation.
- Espace membre : tableau de bord personnel, projets et tâches filtrés.
- Paramètres par rôle, dont une section Organisation pour les administrateurs.
- Thème clair / sombre, composants accessibles et états de chargement soignés.

## Scripts

```bash
pnpm dev        # serveur de développement
pnpm build      # vérification TypeScript + build de production
pnpm preview    # prévisualisation du build
pnpm lint       # analyse ESLint
pnpm test       # tests en mode watch
pnpm test:run   # tests en une passe
```

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, React Router, Axios, Chart.js, Vitest.
