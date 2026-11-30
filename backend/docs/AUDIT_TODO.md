# Audit des tâches en attente — backend

Date : 2026-11-30

## Résumé

L'audit des sources et de la documentation du backend n'a trouvé aucun marqueur `TODO`,
`FIXME` ou `XXX` correspondant à une fonctionnalité backend inachevée.
Les mentions `TODO` dans [BILAN_BUGS.md](./BILAN_BUGS.md) concernent d'anciens problèmes
frontend ; son introduction indique que les corrections backend et service IA sont terminées.

Les éléments ci-dessous sont les seules tâches ouvertes repérées ou incohérences à résoudre.
Le point RLS est une divergence de documentation et d'implémentation à vérifier, pas la preuve
d'une fuite de données.

## Tâches ouvertes

### P1 — Fournir une procédure reproductible pour le rôle PostgreSQL applicatif

- **Constat :** [SCHEMA_BASE.md](./SCHEMA_BASE.md) recommande un rôle sans privilèges de
  superutilisateur, propriétaire des tables ou `BYPASSRLS`, mais ne fournit qu'un extrait SQL
  avec un mot de passe fictif. Le modèle [../.env.example](../.env.example) utilise déjà
  `projectmanager_app`. L'audit n'a trouvé aucun script de provisionnement de ce rôle dans le
  dépôt de la base de données.
- **À faire :** ajouter une procédure/script sûr et documenté, sans mot de passe réel ni secret
  commité. Définir les privilèges minimaux utiles au backend et le moment où appliquer la
  procédure par rapport aux migrations.
- **Critères de validation :** le rôle n'est ni superutilisateur, ni propriétaire des tables,
  ni `BYPASSRLS`; le backend peut démarrer et exécuter ses opérations avec ce rôle; les tests
  d'isolation entre organisations passent.

### P1 — Résoudre la divergence sur la portée du contexte RLS

- **Constat :** la documentation de la base recommande un contexte limité à la transaction
  (`set_config(..., true)`), tandis que
  [`MultiOrganisationConfig`](../src/main/java/com/gestionsuivis/backend/config/MultiOrganisationConfig.java)
  positionne le contexte avec `set_config(..., false)` à chaque emprunt d'une connexion.
- **À faire :** vérifier le comportement réel avec le gestionnaire de transactions et le pool
  de connexions utilisés, puis choisir et documenter une stratégie cohérente. Ajouter un test
  d'intégration PostgreSQL qui vérifie qu'une connexion réutilisée ne conserve jamais le contexte
  d'une autre organisation.
- **Précaution :** ne pas remplacer simplement `false` par `true` sans vérifier le moment où la
  connexion est empruntée et où la transaction démarre.

### P2 — Mettre à jour les références obsolètes à Gemini

- **Constat :** [API.md](./API.md) décrit encore l'architecture comme se terminant par Gemini.
  Plusieurs commentaires Java backend mentionnent également Gemini. Le service IA séparé utilise
  actuellement Groq ; le backend appelle FastAPI et ne contacte pas directement le fournisseur.
- **À faire :** corriger la documentation et les commentaires pour refléter cette frontière, ou
  employer une formulation indépendante du fournisseur dans le backend.
- **Critères de validation :** aucune documentation backend ne laisse entendre que Spring Boot
  appelle Gemini directement; aucun changement fonctionnel n'est introduit.

## Éléments considérés comme terminés

- Les problèmes de compatibilité backend ↔ frontend listés dans la section 1 de
  [BILAN_BUGS.md](./BILAN_BUGS.md) sont indiqués comme corrigés.
- Les listes frontend et service IA du bilan sont également marquées comme corrigées; elles ne
  sont pas reprises comme tâches backend.

## Limite de l'audit

Cet audit est statique : aucune base PostgreSQL ni aucun pool de connexions n'a été démarré.
Les critères portant sur le rôle applicatif et l'isolation RLS restent à confirmer par les tests
d'intégration indiqués ci-dessus.
