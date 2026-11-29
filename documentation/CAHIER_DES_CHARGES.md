# Cahier des charges fonctionnel et technique — Gestion-Suivis

**Projet :** Gestion Suivis — ProjectManager SaaS  
**Version :** 1.0  
**Date :** 29 novembre 2026  
**Dépôt :** [kiotaka008/Gestion-Suivis](https://github.com/kiotaka008/Gestion-Suivis)  
**Branche de référence :** `develop`  
**Nature du document :** cahier des charges établi à partir des éléments présents dans le dépôt Git.

---

## 1. Présentation générale

### 1.1 Contexte

Gestion-Suivis est une plateforme web de gestion de projets et d'équipes. Elle vise à centraliser les informations relatives aux organisations, utilisateurs, projets, activités, affectations, notifications et échanges avec un assistant d'intelligence artificielle.

Le dépôt décrit une architecture en trois composants : une interface web React/TypeScript, une API principale Java/Spring Boot et un service d'intelligence artificielle Python/FastAPI. Les données applicatives sont stockées dans PostgreSQL.

### 1.2 Problématique

Le suivi d'activités et de projets peut être dispersé entre plusieurs outils et échanges. Cette dispersion rend plus difficile la consultation de l'avancement, l'identification des tâches bloquées ou urgentes, la coordination des membres et la production de synthèses.

La plateforme doit fournir un espace centralisé dans lequel les utilisateurs autorisés peuvent organiser les projets, répartir les activités, suivre leur état et consulter des informations utiles à la prise de décision.

### 1.3 Objectif général

Concevoir et réaliser une application web permettant de gérer les projets et les équipes, de suivre les activités et leur progression, et d'exploiter des fonctions d'assistance par IA pour faciliter l'analyse et la communication autour des projets.

### 1.4 Objectifs spécifiques

- Centraliser les utilisateurs et les projets au sein d'organisations.
- Gérer les rôles et les droits d'accès.
- Créer, consulter et mettre à jour les projets.
- Décomposer les projets en activités et attribuer celles-ci aux utilisateurs.
- Suivre les statuts, priorités, échéances et pourcentages d'avancement.
- Informer les utilisateurs des événements pertinents.
- Conserver une trace des opérations importantes.
- Proposer un assistant IA pour le dialogue, les résumés, l'analyse des risques et la génération de rapports.
- Protéger les données et isoler les informations de chaque organisation.

## 2. Périmètre du projet

### 2.1 Fonctionnalités incluses

Le périmètre fonctionnel décrit dans ce document comprend :

1. Authentification et gestion des comptes.
2. Gestion des organisations et séparation des données.
3. Gestion des rôles : administrateur, responsable (manager) et membre.
4. Gestion des projets.
5. Gestion des membres d'un projet.
6. Gestion et affectation des activités.
7. Suivi de l'avancement, des priorités, des statuts et des échéances.
8. Notifications.
9. Journalisation et traçabilité.
10. Assistant IA et historique des conversations.
11. Suivi de l'utilisation du service IA.
12. Interface de tableau de bord et consultation des informations.

### 2.2 Hors périmètre ou non confirmé

Les éléments suivants ne sont pas suffisamment établis par les documents consultés et ne sont donc pas considérés comme des exigences acquises : application mobile native, facturation et paiement SaaS, intégration à un ERP/CRM, gestion des congés, calendrier partagé avancé, diagramme de Gantt, visioconférence et signature électronique.

Ils pourront faire l'objet d'une évolution après validation des besoins.

## 3. Acteurs et droits d'accès

Le schéma de base de données définit trois rôles globaux : `admin`, `manager` et `member`.

| Acteur | Responsabilités et droits attendus |
|---|---|
| Administrateur | Administrer les utilisateurs de son organisation, superviser les projets et les données de son organisation, gérer les accès et consulter les informations d'administration. |
| Responsable / Manager | Créer et gérer les projets dont il est responsable, organiser les membres du projet, créer et suivre les activités, affecter les activités et consulter l'avancement. |
| Membre | Consulter les projets auxquels il participe, consulter les activités accessibles, mettre à jour les activités qui lui sont attribuées et suivre les notifications le concernant. |

**Règle de sécurité :** les droits effectifs doivent être contrôlés par le backend. Masquer une action dans l'interface ne constitue pas une protection suffisante.

La matrice exacte des permissions fines (suppression, transfert de responsabilité, modification d'une activité affectée à un autre membre, consultation des journaux) doit être confirmée par le responsable fonctionnel avant la recette.

## 4. Description fonctionnelle détaillée

### 4.1 Authentification et comptes utilisateurs

Le système doit permettre aux utilisateurs autorisés de s'authentifier et d'accéder aux fonctionnalités correspondant à leur rôle.

Exigences :
- Connexion avec des identifiants personnels.
- Gestion sécurisée des mots de passe (stockage sous forme de hash, jamais en clair).
- Émission et vérification d'un jeton d'authentification côté backend (JWT indiqué dans le README).
- Activation et désactivation d'un compte.
- Consultation et mise à jour des informations de profil autorisées.
- Enregistrement de la date de dernière connexion lorsque disponible.
- Refus d'accès aux utilisateurs non authentifiés ou désactivés.

Les modalités d'inscription, de récupération de mot de passe, de vérification d'adresse électronique et de durée de validité des jetons restent à préciser si elles ne sont pas déjà définies dans l'implémentation.

### 4.2 Organisations et isolation des données

La base de données prévoit une entité Organisation. Chaque utilisateur, projet et donnée métier principale est rattaché à une organisation.

Exigences :
- Créer et identifier une organisation.
- Associer les utilisateurs à leur organisation.
- Rattacher les projets, activités, notifications et données IA à la bonne organisation.
- Empêcher un utilisateur d'accéder aux données d'une autre organisation.
- Appliquer le contrôle d'accès au niveau du backend et renforcer celui-ci par les mécanismes de sécurité PostgreSQL (Row-Level Security).

L'isolation doit être vérifiée pour les lectures, créations, modifications et suppressions. Les tests doivent notamment démontrer qu'un utilisateur d'une organisation ne peut pas consulter les projets ou conversations d'une autre organisation.

### 4.3 Gestion des projets

Un projet représente un ensemble d'activités poursuivant un objectif commun.

Données principales prévues :
- Nom du projet.
- Description.
- Organisation propriétaire.
- Responsable (propriétaire du projet).
- Statut.
- Priorité.
- Pourcentage d'avancement.
- Date de début.
- Date d'échéance.
- Dates de création et de dernière modification.

Statuts prévus par le schéma :
- `active` : projet en cours.
- `on_hold` : projet mis en attente.
- `completed` : projet terminé.
- `archived` : projet archivé.

Priorités prévues :
- `low` : faible.
- `medium` : moyenne.
- `high` : élevée.
- `urgent` : urgente.

Fonctions attendues :
- Créer un projet.
- Consulter la liste des projets accessibles.
- Consulter le détail d'un projet.
- Modifier les informations autorisées.
- Changer le statut et la priorité selon les droits.
- Définir un responsable.
- Définir les dates du projet.
- Consulter les activités et les membres associés.
- Filtrer les projets par statut, responsable, priorité ou échéance.
- Archiver un projet selon les règles de gestion.

Règles de cohérence :
- Le nom du projet est obligatoire et ne doit pas être vide.
- Le pourcentage d'avancement est compris entre 0 et 100.
- La date d'échéance ne peut pas précéder la date de début.
- Le responsable doit appartenir à la même organisation que le projet.
- Le statut et l'avancement doivent rester cohérents. Les conditions exactes de passage à `completed` sont à formaliser et valider.

### 4.4 Membres des projets

Un projet peut associer plusieurs utilisateurs de la même organisation.

Fonctions attendues :
- Ajouter un membre à un projet.
- Consulter la liste des membres d'un projet.
- Définir le rôle du membre dans le projet.
- Retirer un membre d'un projet selon les droits autorisés.
- Conserver une association cohérente entre projet, organisation et utilisateur.

Le modèle de données prévoit les rôles de participation `owner` et `member`. Le responsable du projet est également référencé dans le projet par `owner_id`.

### 4.5 Gestion des activités

Une activité représente une unité de travail rattachée à un projet.

Données principales :
- Projet associé.
- Titre.
- Description.
- Statut.
- Priorité.
- Pourcentage d'avancement.
- Utilisateur assigné, éventuellement absent.
- Date d'échéance.
- Dates de création et de mise à jour.

Statuts prévus :
- `todo` : à faire.
- `in_progress` : en cours.
- `done` : terminée.
- `blocked` : bloquée.

Priorités : faible, moyenne, élevée et urgente.

Fonctions attendues :
- Créer une activité dans un projet.
- Consulter les activités d'un projet.
- Modifier le titre, la description, le statut, la priorité et l'échéance selon les droits.
- Affecter une activité à un utilisateur de la même organisation.
- Modifier l'affectation selon les droits.
- Mettre à jour l'avancement.
- Identifier les activités terminées, en cours, à faire ou bloquées.
- Filtrer les activités par statut, priorité, responsable ou échéance.

Règles de cohérence :
- Le titre est obligatoire et non vide.
- L'activité est obligatoirement rattachée à un projet.
- L'avancement est compris entre 0 et 100.
- L'utilisateur affecté, s'il existe, appartient à la même organisation.
- Une activité ne doit pas être accessible en dehors des droits accordés sur son projet.

### 4.6 Tableau de bord et indicateurs

L'interface doit présenter une synthèse des données auxquelles l'utilisateur a droit.

Indicateurs fonctionnels attendus :
- Nombre de projets par statut.
- Nombre d'activités par statut.
- Avancement des projets.
- Activités urgentes ou bloquées.
- Échéances proches ou dépassées.
- Répartition des activités par utilisateur, lorsque l'utilisateur dispose du droit de consultation.

Les indicateurs doivent être calculés à partir des données persistées et filtrés selon l'organisation et les permissions de l'utilisateur. Les règles exactes de calcul de l'avancement global doivent être documentées et uniformes entre les écrans et les rapports.

### 4.7 Notifications

Le système doit notifier les utilisateurs lorsqu'un événement pertinent les concerne.

Le modèle de données prévoit les catégories suivantes :
- `project` : événement relatif à un projet.
- `activity` : événement relatif à une activité.
- `comment` : événement lié à un commentaire.
- `deadline` : échéance.
- `ai` : événement lié à l'IA.
- `user` : événement relatif à un compte.

Fonctions attendues :
- Créer une notification pour le destinataire concerné.
- Consulter les notifications personnelles.
- Distinguer les notifications lues et non lues.
- Marquer une notification comme lue.
- Afficher un titre, un message et une date.

Les déclencheurs exacts de chaque notification et les éventuels canaux externes (courriel, SMS, push) restent à confirmer. Le schéma actuel décrit avant tout des notifications internes à l'application.

### 4.8 Journal d'audit

Le système doit conserver des traces des opérations importantes afin de faciliter le contrôle et l'analyse des incidents.

Informations prévues :
- Organisation concernée, si elle existe encore.
- Utilisateur auteur, si disponible.
- Action effectuée.
- Type et identifiant de l'entité concernée.
- Métadonnées complémentaires.
- Date de l'événement.

Les journaux doivent être consultables uniquement par les profils autorisés. Ils ne doivent pas contenir de mots de passe, clés API, jetons ou autres secrets.

### 4.9 Assistant d'intelligence artificielle

Le dépôt prévoit un service IA séparé, développé avec Python et FastAPI. La documentation du service mentionne Groq et le modèle `llama-3.3-70b-versatile`.

Fonctionnalités documentées :
- Chat conversationnel.
- Résumé de contenu.
- Analyse des risques d'un projet.
- Génération de rapports structurés.
- Classification de texte.
- Extraction d'informations.
- Mode de réponse simulée pour certains tests ou environnements, lorsque configuré.

L'assistant doit aider l'utilisateur à comprendre les informations disponibles et à préparer des analyses. Ses réponses constituent une aide et ne remplacent pas la validation humaine des décisions de gestion.

#### Architecture et règles d'intégration IA

Le flux prévu est :

`Frontend React → Backend Spring Boot → Service IA FastAPI → Fournisseur LLM`

Exigences :
- Le frontend ne doit jamais appeler directement le service IA.
- Le backend principal authentifie l'utilisateur et vérifie ses droits.
- Le backend est seul détenteur de la clé interne du service IA.
- Les requêtes internes utilisent le header `X-Internal-API-Key`.
- Le service IA n'est pas exposé publiquement.
- Les conversations et messages sont persistés dans la base principale.
- Le backend récupère l'historique, l'envoie au service IA et sauvegarde la réponse.
- Les erreurs du fournisseur IA doivent être gérées sans exposer les secrets ou données internes.

Endpoints IA mentionnés dans la documentation :
- `POST /api/ai/chat`
- `POST /api/ai/chat/stream` (guide d'intégration)
- `POST /api/ai/summarize`
- `POST /api/ai/analyze-risks`
- `POST /api/ai/classify`
- `POST /api/ai/extract`
- `POST /api/ai/generate-report`
- `GET /api/ai/conversations` (guide d'intégration)
- `GET /health` (contrôle de santé du service)

Le catalogue définitif des routes doit être vérifié dans le code et dans la documentation OpenAPI avant la recette.

#### Historique et suivi d'utilisation IA

La base prévoit :
- Des conversations rattachées à un utilisateur et à une organisation.
- Des messages avec rôle `user` ou `assistant`.
- Le contenu et le nombre de tokens utilisés, lorsque disponible.
- Des événements d'utilisation indiquant l'endpoint, le modèle, les tokens, le coût estimé, le statut et la date.

Les utilisateurs ne doivent accéder qu'à leurs conversations autorisées. Les statistiques d'utilisation doivent être réservées aux profils habilités.

## 5. Exigences non fonctionnelles

### 5.1 Sécurité

- Authentification obligatoire pour les fonctions privées.
- Autorisation vérifiée côté backend pour chaque opération.
- Hashage robuste des mots de passe.
- Secrets et clés API stockés dans des variables d'environnement ou un gestionnaire de secrets.
- Aucune clé IA dans le code frontend.
- Communication interne protégée entre backend et service IA.
- Contrôle d'isolation des organisations.
- Validation des entrées et gestion des erreurs.
- Protection contre les accès directs non autorisés aux ressources.
- Journalisation sans fuite de données sensibles.

### 5.2 Performance et disponibilité

- Les listes et tableaux de bord doivent éviter les chargements inutilement volumineux.
- Les requêtes fréquentes doivent être optimisées et indexées.
- Les appels IA doivent prévoir des délais d'attente et une gestion des indisponibilités du fournisseur.
- L'indisponibilité du service IA ne doit pas empêcher les fonctionnalités principales de gestion des projets.
- Les objectifs chiffrés de temps de réponse et de disponibilité restent à fixer.

### 5.3 Ergonomie et compatibilité

- Interface claire, cohérente et responsive.
- Navigation compréhensible selon le rôle.
- Messages explicites en cas d'erreur, de validation ou d'absence de données.
- Prise en charge des navigateurs modernes.
- Accessibilité et lisibilité à prendre en compte dans les formulaires, tableaux et indicateurs.

### 5.4 Maintenabilité

- Séparation claire entre interface, API principale, base de données et service IA.
- Code organisé et documenté.
- Tests automatisés pour les règles métier et les contrôles de sécurité.
- Migrations de base de données versionnées.
- Documentation d'installation, de configuration et d'intégration maintenue à jour.

## 6. Architecture technique de référence

| Couche | Technologie documentée | Responsabilité |
|---|---|---|
| Frontend | React / TypeScript | Interface utilisateur, tableaux de bord et interactions |
| Backend principal | Java 21 / Spring Boot | API REST, authentification, autorisations, logique métier et relais IA |
| Base de données | PostgreSQL | Persistance des utilisateurs, organisations, projets, activités, notifications, audit et données IA |
| Service IA | Python 3.12 / FastAPI | Exposition interne des fonctions IA |
| Fournisseur IA | Groq, modèle documenté `llama-3.3-70b-versatile` | Génération et analyse de texte |
| Tests IA | pytest / pytest-asyncio | Tests du micro-service IA |

Le frontend communique uniquement avec le backend principal. Le backend communique avec PostgreSQL et, lorsque nécessaire, avec le service IA.

## 7. Modèle de données — principaux objets

Le schéma PostgreSQL consulté prévoit notamment :

| Entité | Rôle |
|---|---|
| `organizations` | Organisation et périmètre d'isolation |
| `users` | Comptes utilisateurs et rôles |
| `projects` | Projets, responsables, statuts, priorités et avancement |
| `project_members` | Participation des utilisateurs aux projets |
| `activities` | Activités rattachées aux projets |
| `notifications` | Notifications destinées aux utilisateurs |
| `audit_logs` | Traces des opérations |
| `ai_conversations` | Conversations avec l'assistant IA |
| `ai_messages` | Messages des conversations |
| `ai_usage_events` | Mesure de l'utilisation du service IA |

Les relations et contraintes détaillées sont définies dans la migration SQL initiale du dépôt. Le présent cahier des charges décrit les besoins fonctionnels ; il ne remplace pas le schéma SQL ni les contrats API.

## 8. Règles de gestion transversales

1. Toute donnée métier doit être associée à la bonne organisation.
2. Un utilisateur ne peut accéder qu'aux ressources autorisées dans son périmètre.
3. Un projet possède un responsable référencé.
4. Les membres d'un projet sont enregistrés dans la relation de participation.
5. Une activité appartient à un projet.
6. Une activité peut être affectée à un utilisateur ou rester sans affectation.
7. Les pourcentages d'avancement sont compris entre 0 et 100.
8. Les dates doivent respecter les contraintes de cohérence.
9. Les changements importants doivent pouvoir être tracés.
10. Les réponses de l'IA sont des propositions d'assistance et ne constituent pas une validation automatique des opérations métier.

## 9. Tests et critères de recette

La livraison sera considérée comme recevable lorsque les scénarios essentiels suivants auront été exécutés avec succès :

### 9.1 Comptes et sécurité
- Un utilisateur valide peut se connecter.
- Un utilisateur invalide ou désactivé ne peut pas accéder aux fonctions privées.
- Un utilisateur ne peut pas effectuer une opération interdite par son rôle.
- Les mots de passe et secrets ne sont jamais exposés dans les réponses ou journaux.

### 9.2 Organisations
- Un utilisateur de l'organisation A ne peut pas lire les données de l'organisation B.
- Les contrôles d'isolation s'appliquent aux projets, activités, notifications et conversations IA.
- Les tests sont réalisés avec un compte de base de données non privilégié, sans contourner les protections RLS.

### 9.3 Projets et activités
- Un projet peut être créé, consulté et modifié par un utilisateur autorisé.
- Les valeurs de progression hors de l'intervalle 0–100 sont rejetées.
- Une date d'échéance antérieure à la date de début est rejetée.
- Une activité ne peut pas être rattachée à un projet d'une autre organisation.
- Une affectation à un utilisateur d'une autre organisation est rejetée.
- Les changements de statut et de priorité respectent les permissions.

### 9.4 Notifications et audit
- Une notification est visible uniquement par son destinataire autorisé.
- Le statut lu/non lu est correctement mis à jour.
- Les opérations importantes génèrent les traces attendues.
- Les journaux ne contiennent aucun secret.

### 9.5 Intelligence artificielle
- Les requêtes IA passent par le backend principal.
- Une requête sans clé interne valide est refusée par le service IA.
- Les conversations et réponses sont sauvegardées.
- Les erreurs ou délais dépassés du fournisseur sont traités proprement.
- Les réponses simulées, si activées, sont limitées aux environnements et usages autorisés.

### 9.6 Interface et qualité
- Les écrans principaux sont utilisables sur ordinateur et mobile.
- Les données affichées respectent les droits d'accès.
- Les tests automatisés du frontend, du backend et du service IA sont exécutés.
- Les résultats et anomalies sont consignés dans un rapport de recette.

## 10. Livrables attendus

- Application web frontend.
- API backend documentée.
- Service IA interne documenté.
- Base de données et migrations versionnées.
- Scripts ou instructions de déploiement.
- Documentation d'installation et de configuration.
- Documentation des API.
- Jeux de données de démonstration distincts des données de production.
- Tests automatisés et rapports d'exécution.
- Guide utilisateur.
- Rapport de recette et liste des limites connues.

## 11. Contraintes et points à clarifier

Le dépôt contient des éléments techniques concrets, mais certains choix fonctionnels ou opérationnels doivent être validés avant de considérer ce document comme une spécification contractuelle définitive :

- Confirmer la matrice détaillée des permissions pour chaque rôle.
- Confirmer les règles de suppression, d'archivage et de restauration des projets et activités.
- Définir les conditions exactes de clôture d'un projet.
- Définir la formule de calcul de l'avancement d'un projet à partir de ses activités.
- Confirmer les déclencheurs des notifications et les canaux utilisés.
- Préciser les règles de partage et de conservation des conversations IA.
- Confirmer les limites d'utilisation, quotas et règles de coût du fournisseur IA.
- Fixer les objectifs mesurables de performance, disponibilité et sauvegarde.
- Clarifier le positionnement SaaS : le schéma prévoit plusieurs organisations, mais les modalités d'inscription, d'abonnement, de facturation et de gestion commerciale ne sont pas décrites dans les éléments consultés.
- Harmoniser la documentation technique lorsque des fichiers mentionnent des technologies ou versions différentes.

Ces points sont signalés comme décisions à prendre ; aucune règle non confirmée ne doit être considérée comme déjà implémentée.

## 12. Conclusion

Gestion-Suivis a pour finalité de fournir une plateforme centralisée de gestion de projets et d'équipes, avec suivi des activités, contrôle des accès, notifications, traçabilité et assistance par intelligence artificielle.

Ce cahier des charges constitue une base de référence fonctionnelle et technique construite à partir du README, du guide d'intégration, de la documentation du service IA et du schéma PostgreSQL présents sur la branche `develop`. Il devra être confronté à l'ensemble du code source, aux tests et aux validations des parties prenantes pour devenir la version finale approuvée.

---

## Références internes du dépôt

- [README.md](../README.md)
- [Guide d'intégration](../INTEGRATION_GUIDE.md)
- [Documentation du service IA](../ai/README.md)
- [Migration initiale PostgreSQL](../ProjectManager_SaaS_Database/database/migrations/20260930_001_projectmanager_initial_schema.sql)
- [Jeu de données de développement](../ProjectManager_SaaS_Database/database/seeds/20260930_002_projectmanager_dev_seed.sql)

**Fin du document.**
