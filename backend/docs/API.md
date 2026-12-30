# API backend Gestion-Suivis

Architecture : **React → Spring Boot → FastAPI → fournisseur IA (Groq)**. Le frontend n'appelle que
cette API ; Spring Boot est le seul à appeler le service IA, et n'appelle jamais le fournisseur IA.

## 1. Démarrage et configuration

Variables d'environnement (aucune n'est obligatoire pour démarrer, sauf la base) :

| Variable | Rôle | Défaut |
|---|---|---|
| `DB_URL` | URL JDBC PostgreSQL (schéma officiel `ProjectManager_SaaS_Database`) | `jdbc:postgresql://localhost:5432/projectmanager` |
| `DB_USERNAME` / `DB_PASSWORD` | identifiants PostgreSQL | `postgres` / vide |
| `JWT_SECRET` | secret HMAC des JWT (32 octets min.) | aléatoire à chaque démarrage (sessions perdues) |
| `JWT_EXPIRATION_MINUTES` | durée du jeton (5-1440) | 60 |
| `COOKIE_SECURE` | `true` en HTTPS (production) | `false` |
| `CORS_ALLOWED_ORIGINS` | origines supplémentaires, séparées par des virgules | — (5173 et 3000 toujours autorisés) |
| `AUTH_REGISTRATION_ENABLED` | ouvre `POST /api/auth/register` | `false` |
| `MAIL_HOST` | hôte SMTP requis pour la récupération | absent (email indisponible) |
| `MAIL_PORT` | port SMTP (587 avec STARTTLS ou 465 avec SSL) | `587` |
| `MAIL_USERNAME` / `MAIL_PASSWORD` | identifiants SMTP | — |
| `MAIL_FROM` | adresse expéditrice | identifiant SMTP |
| `MAIL_FROM_NAME` / `MAIL_REPLY_TO` | nom expéditeur / adresse de réponse facultative | `Gestion-Suivis` / — |
| `MAIL_STARTTLS` / `MAIL_SSL` | chiffrement SMTP | `true` / `false` |
| `MAIL_LOG_ONLY` | écrit les emails dans les journaux au lieu de les envoyer (tests uniquement) | `false` |
| `FRONTEND_URL` | adresse du frontend insérée dans les liens d'email | `http://localhost:5173` |
| `SERVER_PORT` | port de l'API | `3000` |
| `AI_SERVICE_URL` | adresse du service FastAPI | absent → IA « indisponible » |
| `AI_INTERNAL_API_KEY` | clé `X-Internal-API-Key` (16 caractères min.) | absent → IA « indisponible » |
| `AI_CONNECT_TIMEOUT_SECONDS` / `AI_READ_TIMEOUT_SECONDS` / `AI_HEALTH_TIMEOUT_SECONDS` | délais IA | 5 / 60 / 3 |
| `ECHEANCES_CRON` | planification du traitement des échéances | `0 0 7 * * *` |
| `JPA_SHOW_SQL` | affiche les requêtes SQL | `false` |

Ports de développement : React (Vite) 5173, Spring Boot 3000, FastAPI 8000, PostgreSQL 5432.

### Configuration de l'envoi d'emails

Copier `backend/.env.example` vers `backend/.env` sur **chaque machine qui exécute le backend**,
puis renseigner les variables SMTP avec les paramètres fournis par le service de messagerie.
Ne pas commiter le `.env` ni partager son mot de passe ; en production, utiliser les secrets du
gestionnaire de déploiement. Le fournisseur doit autoriser l'adresse `MAIL_FROM`. Gmail nécessite
généralement un mot de passe d'application ; un mot de passe de compte seul ne suffit pas.

Exemple Gmail pour `backend/.env` (remplacer les deux valeurs fictives localement) :

```properties
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=adresse@gmail.com
MAIL_PASSWORD=mot-de-passe-d-application-Google
MAIL_FROM=adresse@gmail.com
MAIL_STARTTLS=true
MAIL_SSL=false
MAIL_LOG_ONLY=false
```

`FRONTEND_URL` doit être joignable par les destinataires des emails. Laisser `localhost` ferait
pointer un lien de réinitialisation vers l'ordinateur de la personne qui clique, pas vers le serveur.
Pour une autre machine, utiliser l'URL LAN ou publique du frontend (de préférence HTTPS). Le serveur
qui exécute le backend doit aussi pouvoir joindre l'hôte SMTP sur le port configuré. `MAIL_LOG_ONLY`
doit rester à `false` pour envoyer réellement ; lorsqu'il manque une configuration SMTP, aucun email
n'est envoyé. Le `202` de `/forgot-password` protège l'existence des comptes et ne confirme pas
l'envoi : vérifier les journaux du backend en cas d'échec.
Recommandé côté frontend : proxy Vite `'/api' → 'http://localhost:3000'` et `VITE_API_URL=/api`.

Base de données : schéma officiel PostgreSQL 15+ (branche `develop`, dossier
`ProjectManager_SaaS_Database`), voir [SCHEMA_BASE.md](SCHEMA_BASE.md). Le backend ne crée ni
ne modifie aucune table (`ddl-auto=validate`).

Sur une base **vide** (aucune organisation), le backend crée au démarrage l'organisation
`gestion-suivis` et le compte `admin@gestion-suivis.com` avec le mot de passe de `INITIAL_ADMIN_PASSWORD`, ou généré et affiché une fois dans le journal (rôle ADMIN, à changer
immédiatement). Avec le jeu de données de développement, utiliser ses comptes
(`rickael@company.com` / `password123`, etc.).

## 2. Conventions

- **Authentification** : JWT dans le cookie HttpOnly `access_token` (`SameSite=Lax`, `Path=/api`),
  posé par `POST /api/auth/login`. Pour les outils (Postman, curl) : en-tête `Authorization: Bearer <jeton>`.
- **CSRF** (requêtes POST/PUT/PATCH/DELETE authentifiées par cookie) : renvoyer la valeur du cookie
  `XSRF-TOKEN` dans l'en-tête `X-XSRF-TOKEN` (comportement par défaut d'Axios ; sans proxy Vite,
  ajouter `withXSRFToken: true`). Non exigé pour la connexion, la déconnexion, l'inscription et les requêtes Bearer.
- **JSON** : camelCase, noms identiques à `src/types/models.ts` ; identifiants UUID en texte ;
  dates-heures ISO-8601 UTC (`2025-01-10T09:00:00Z`) ; dates `YYYY-MM-DD`.
- **Multi-organisation** : chaque utilisateur appartient à une organisation ; toutes les données
  renvoyées sont limitées à son organisation (filtre Hibernate `@TenantId` + RLS PostgreSQL).
  Une ressource d'une autre organisation répond 404.
- **Énumérations** (valeurs JSON = valeurs des types ENUM PostgreSQL = frontend) :
  - rôles applicatifs `super_admin` (équipe plateforme) et, dans une organisation cliente, `admin`, `manager`, `member` (= EMPLOYE) ;
  - rôles d'équipe plateforme `super_admin`, `support`, `finance` ; ils ne remplacent pas le rôle applicatif `super_admin` ;
  - projets `active`, `on_hold`, `completed`, `archived` ;
  - activités `todo`, `in_progress`, `done`, `blocked` (le retard est calculé : `isOverdue`) ;
  - priorités `low`, `medium`, `high`, `urgent` ;
  - notifications `project`, `activity`, `comment`, `deadline`, `ai`, `user`.
- **Pagination** : `?page=1&perPage=20&sortBy=dueDate&sortOrder=asc` (page à partir de 1, `perPage` ≤ 100).
  Réponse : `{ "data": [...], "meta": { "page": 1, "perPage": 20, "total": 57, "totalPages": 3 } }`.
- **PATCH** : un champ absent ou `null` n'est pas modifié.
- **Erreurs** : `{ timestamp, status, code, message, path, errors? }`, `errors: [{ field, message }]`.

| HTTP | `code` | Cas |
|---|---|---|
| 400 | BAD_REQUEST | JSON mal formé, paramètre de mauvais type, tri ou période inconnus |
| 401 | UNAUTHORIZED | non connecté, session expirée, compte désactivé, identifiants faux |
| 403 | FORBIDDEN | rôle insuffisant, ressource d'un autre utilisateur, jeton CSRF absent |
| 404 | NOT_FOUND | ressource inexistante |
| 409 | CONFLICT | email déjà utilisé dans l'organisation, retrait du chef de projet, dernier administrateur… |
| 422 | VALIDATION_ERROR | champs invalides, valeur d'énumération refusée, incohérence (dates) |
| 429 | RATE_LIMITED | limite du service IA (en-tête `Retry-After`) |
| 502 / 503 | SERVER_ERROR | réponse IA inattendue / service IA indisponible |
| 500 | SERVER_ERROR | erreur interne (aucun détail renvoyé) |

Exemple 422 :
```json
{ "timestamp": "2026-11-01T10:15:30Z", "status": 422, "code": "VALIDATION_ERROR",
  "message": "Les données envoyées sont invalides.", "path": "/api/projects",
  "errors": [ { "field": "name", "message": "Le nom du projet est obligatoire." } ] }
```

## 3. Permissions

| Rôle | Périmètre |
|---|---|
| ADMIN | toutes les données de l'organisation ; gestion des utilisateurs, changement de chef, suppression des projets |
| MANAGER | consultation de tous les projets, activités et utilisateurs de l'organisation ; création de projets ; gestion des projets dont il est chef |
| EMPLOYE | ses activités (lecture ; mise à jour de `status`, `progress`), projets dont il est membre, chef ou affecté |

Un chef de projet gère son projet quel que soit son rôle. Toutes les vérifications sont faites
dans les services ; un identifiant d'une ressource non autorisée donne 403
(404 pour les notifications et conversations d'un autre utilisateur).

## 4. Endpoints

Légende frontend : **U** utilisé par React, **D** défini dans un service React, **N** nouveau.

### Authentification — `/api/auth`
| Méthode | URL | Corps | Réponse | Rôles | Front |
|---|---|---|---|---|---|
| POST | `/login` | `{ email, password, organization? }` | 200 `{ user }` + cookie ; 401 ; 422 (`organization` requis si l'email existe dans plusieurs organisations) | public | U |
| POST | `/logout` | — | 204, cookie effacé | public | U |
| GET | `/me` | — | 200 `User` ; 401 | connecté | U |
| GET | `/csrf` | — | 204 + cookie `XSRF-TOKEN` | public | N |
| POST | `/change-password` | `{ currentPassword, newPassword }` | 204 ; 422 | connecté | N |
| POST | `/register` | `{ name, email, password, organization? }` | 201 `User` ; 403 si fermé ; 409 ; 422 (`organization` requis s'il y en a plusieurs) | public | N |

### Utilisateurs — `/api/users`
| Méthode | URL | Paramètres / corps | Réponse | Rôles | Front |
|---|---|---|---|---|---|
| GET | `/` | `page, perPage, sortBy (name, email, role, isActive, createdAt), sortOrder, search, role, isActive` | `{ data: User[], meta }` | ADMIN, MANAGER | D |
| GET | `/me` | — | `User` | connecté | N |
| PATCH | `/me` | `{ name?, email?, avatarUrl? }` | `User` | connecté | N |
| GET | `/{id}` | — | `User` | ADMIN, MANAGER, soi-même | D |
| POST | `/` | `{ name, email, role, password, isActive? }` | 201 `User` ; 409 | ADMIN | N |
| PATCH | `/{id}` | `{ name?, email?, role?, avatarUrl? }` | `User` | ADMIN | D |
| POST | `/{id}/activate` | — | 204 | ADMIN | N |
| POST | `/{id}/deactivate` | — | 204 ; 409 (soi-même, dernier admin) | ADMIN | D |
| DELETE | `/{id}` | — | 204 ; 409 si chef de projet, affecté ou propriétaire de conversations | ADMIN | N |

`User` = type frontend + `organizationId`, `lastLoginAt`.

### Projets — `/api/projects`
| Méthode | URL | Paramètres / corps | Réponse | Rôles | Front |
|---|---|---|---|---|---|
| GET | `/` | `page, perPage, sortBy (name, status, priority, startDate, dueDate, createdAt, updatedAt), sortOrder, search, status, priority, ownerId` | `{ data: Project[], meta }` | connecté (périmètre) | D |
| GET | `/{id}` | — | `Project` | périmètre | D |
| POST | `/` | `{ name, description?, status?, priority?, startDate?, dueDate?, ownerId?, memberIds? }` | 201 `Project` | ADMIN, MANAGER | D |
| PATCH | `/{id}` | mêmes champs, facultatifs (`ownerId` : ADMIN seulement) | `Project` | ADMIN, chef de projet | D |
| DELETE | `/{id}` | — | 204 | ADMIN | D |
| POST | `/{id}/members` | `{ userId }` | `Project` | gestionnaires du projet | N |
| DELETE | `/{id}/members/{userId}` | — | `Project` ; 409 pour le chef | gestionnaires du projet | N |
| GET | `/{id}/activities` | `page, perPage, sortBy, sortOrder, status, priority` | `{ data: Activity[], meta }` | périmètre | N |

`Project` = type frontend + `isOverdue`. Le chef de projet est membre (`project_members.role = owner`).
`progress` (colonne `projects.progress`) est recalculé à chaque modification d'activité
(moyenne des activités, une activité terminée = 100 %).

### Activités — `/api/activities`
| Méthode | URL | Paramètres / corps | Réponse | Rôles | Front |
|---|---|---|---|---|---|
| GET | `/` | `page, perPage, sortBy (title, status, priority, progress, startDate, dueDate, createdAt, updatedAt), sortOrder, search, status, priority, projectId, assigneeId, overdue` | `{ data: Activity[], meta }` | périmètre | D |
| GET | `/{id}` | — | `Activity` | gestionnaires, personne affectée | D |
| POST | `/` | `{ title, projectId, description?, status?, priority?, assigneeId?, startDate?, dueDate?, progress? }` | 201 `Activity` ; 409 projet clos | gestionnaires du projet | D |
| PATCH | `/{id}` | mêmes champs | `Activity` | gestionnaires ; personne affectée : `status, progress` | D |
| DELETE | `/{id}` | — | 204 | gestionnaires du projet | D |

`Activity` = type frontend + `projectName`, `startDate`, `isOverdue`, `completedAt`.
Passer `status` à `done` met `progress` à 100. `completedAt` est approximatif (dernière
modification d'une activité terminée : le schéma n'a pas de date d'achèvement).

### Notifications — `/api/notifications` (uniquement les siennes)
| Méthode | URL | Paramètres | Réponse |
|---|---|---|---|
| GET | `/` | `page, perPage, type, status (all, read, unread)` | `{ data: Notification[], meta }` |
| GET | `/unread-count` | — | `{ count }` |
| PATCH | `/{id}/read` | — | 204 |
| POST | `/read-all` | — | 204 |
| DELETE | `/{id}` | — | 204 |

Créées automatiquement : affectation d'activité, fin d'activité (chef de projet), ajout à un
projet, et chaque jour à 7 h (organisation par organisation) les rappels d'échéance (≤ 2 jours)
et les alertes de retard des activités échues.

### Tableau de bord et bilans (calculés par le backend)
| Méthode | URL | Paramètres | Réponse | Rôles |
|---|---|---|---|---|
| GET | `/api/dashboard/stats` | — | totaux, `monthlyEvolution`, `statusDistribution`, `tasksPerWeek`, `upcomingDeadlines`, `recentActivities` (formats de `mocks/dashboardStats.ts`) | connecté (périmètre) |
| GET | `/api/reports/overview` | `period` ou `from` + `to` | `Bilan` | connecté (périmètre) |
| GET | `/api/reports/users/{id}` | idem | `Bilan` | ADMIN, MANAGER, soi-même |
| GET | `/api/reports/projects/{id}` | idem | `Bilan` | qui voit le projet |

`period` : `week`, `month`, `year` (cahier des charges) ou `7d`, `30d`, `3m`, `6m`, `12m` (sélecteur du frontend) ; 30d par défaut.
`Bilan` : `completionRate`, `overdueRate`, `averageCompletionDays` (approximatif), compteurs, `monthlyEvolution`, `statusDistribution`, `priorityDistribution`, `projectsSummary`.

### Suivi pour le module IA — `/api/suivi` (mêmes permissions)
| Méthode | URL | Paramètres | Réponse |
|---|---|---|---|
| GET | `/taches-non-accomplies` | `page, perPage, sortBy, sortOrder, projectId, assigneeId` | tâches non terminées échues (`reason: overdue`, `daysOverdue`) |
| GET | `/taches-sans-progression` | `page, perPage, days (7), projectId` | `reason: not_started` ou `no_progress` |
| GET | `/indicateurs-risque` | `projectId?` | liste triée : `riskLevel` (`low…critical`), `reasons`, `expectedProgress`, `overdueRate`… |

### Assistant IA — `/api/ai` (via FastAPI)
| Méthode | URL | Corps | Réponse | Rôles |
|---|---|---|---|---|
| POST | `/chat` | `{ conversationId?, content }` (≤ 8000 caractères) | `{ conversationId, message: { id, role, content, createdAt } }` | connecté |
| GET | `/conversations` | `page, perPage` | `{ data: [{ id, title, preview, messageCount, createdAt, updatedAt }], meta }` | les siennes |
| GET | `/conversations/{id}/messages` | `page, perPage` | `{ data: Message[], meta }` | propriétaire |
| DELETE | `/conversations/{id}` | — | 204 | propriétaire |
| POST | `/projects/{id}/risk-analysis` | — | `{ projectId, overallRisk, risks[], summary, indicators, model }` | qui voit le projet |
| POST | `/reports` | `{ reportType: weekly\|monthly\|project\|productivity, projectId? }` | `{ reportType, title, content, sections, model }` | connecté (périmètre) |
| GET | `/health` | — | `{ disponible, statut, version, environnement, latenceMs }` | ADMIN |

Lorsque le réglage plateforme « Assistant IA » est désactivé, les routes `/api/ai/**` sont refusées aux comptes des organisations clientes (403). Les comptes de l'équipe éditeur ne sont pas soumis aux règles d'accès des organisations clientes.

Le backend ajoute à la question un résumé des seules données visibles par l'utilisateur
(sans email ni nom de collègue), conserve l'historique (49 derniers messages renvoyés à
FastAPI), trace la consommation de jetons (`ai_messages.tokens_used`, `ai_usage_events`),
et ne refait jamais un appel en échec.

## 5. Exemples curl

```bash
# Connexion (enregistre le cookie)
curl -i -c cookies.txt -H "Content-Type: application/json" \
     -d '{"email":"admin@gestion-suivis.com","password":"MOT_DE_PASSE"}' \
     http://localhost:3000/api/auth/login

# Lecture avec le cookie
curl -b cookies.txt "http://localhost:3000/api/projects?page=1&perPage=20&sortBy=dueDate&sortOrder=asc"

# Écriture avec le cookie : récupérer XSRF-TOKEN puis l'envoyer en en-tête
curl -c cookies.txt -b cookies.txt http://localhost:3000/api/auth/csrf
curl -b cookies.txt -H "X-XSRF-TOKEN: <valeur du cookie XSRF-TOKEN>" -H "Content-Type: application/json" \
     -d '{"name":"Migration cloud","priority":"high","dueDate":"2025-12-31"}' \
     http://localhost:3000/api/projects

# Variante Postman / scripts : jeton Bearer (pas de CSRF)
curl -H "Authorization: Bearer <jeton>" http://localhost:3000/api/suivi/taches-non-accomplies
```

## 6. Intégration avec le frontend (réalisée)

- Le frontend appelle `/api` via le proxy Vite (`VITE_API_URL=/api`, `VITE_BACKEND_URL=http://localhost:3000`) :
  même origine pour le navigateur, donc cookie de session et jeton CSRF fonctionnent sans CORS.
- Toutes les pages utilisent l'API (`src/services/*`) : projets, activités, utilisateurs,
  notifications, tableau de bord, rapports, profil, mot de passe, inscription, assistant IA
  (le `conversationId` est conservé d'un message à l'autre).
- Routes protégées (`ProtectedRoute`), déconnexion réelle depuis l'en-tête, messages d'erreur
  du backend affichés tels quels, champ « Organisation » proposé quand la connexion le demande.
- Restent côté frontend : `src/mocks/aiMessages.ts` (type des messages et questions suggérées).

## Compte, organisation et console éditeur

### Compte (public) — `/api/auth`
| Méthode | URL | Corps | Réponse |
|---|---|---|---|
| GET | `/config` | — | `{ registrationEnabled, companySignupEnabled, passwordResetEnabled, aiAssistantEnabled }` |
| POST | `/forgot-password` | `{ email }` | 202 que le compte existe ou non ; 429 (3 par heure et par email) ; 503 si SMTP absent |
| POST | `/reset-password` | `{ token, newPassword }` | 204 ; 422 lien invalide, expiré (30 min) ou déjà utilisé. Ferme toutes les sessions |
| POST | `/register-company` | `{ company, name, email, password }` | 201 `{ organization, organizationName }` ; 403 si fermé |

Le mot de passe oublié envoie un lien `FRONTEND_URL/reset-password#token=…`, valable 30 minutes et
utilisable une seule fois (jeton stocké haché en SHA-256). Configurer SMTP avec les variables
ci-dessus pour activer le parcours. En production, définir un `JWT_SECRET` stable d'au moins 32 octets.

`POST /login` accepte `remember: true` (session de 14 jours). `POST /change-password` ferme les autres sessions.
`GET/PATCH /api/users/me/notification-preferences` : `{ project, activity, deadline }`.
`PATCH /api/projects/{id}` et `/api/activities/{id}` acceptent `clearFields: ["dueDate", ...]` pour vider un champ.

### Organisation — `/api/organization` (admin)
`GET`, `PATCH` (`name`, `contactEmail`, `country`, `website`), `POST /plan` (`{ plan }` : demande à valider par
l'éditeur), `GET /invoices`, `POST /delete` (`{ password }`).

### Console éditeur — `/api/platform` (super_admin)
| Route | Équipe |
|---|---|
| `GET /stats`, `/organizations`, `/invoices`, `/team`, `/settings` | tous |
| `PATCH /invoices/{id}` `{ status }` | super_admin, finance |
| `POST /organizations`, `PATCH`/`DELETE /organizations/{id}`, `POST /team`, `POST /team/{id}/activate` et `/deactivate`, `PATCH /settings` | super_admin |

La console ne lit que des totaux et le contact de chaque organisation. Organisation suspendue : 403 ;
maintenance : 503 ; sièges épuisés : 409. Montants en euros.
