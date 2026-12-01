# Suivi de l'audit backend

Mise à jour : 2026-11-30

L'audit du code n'a trouvé aucun marqueur `TODO`, `FIXME` ou `XXX` correspondant à une
fonctionnalité backend inachevée. Les mentions des anciens problèmes frontend et IA dans
[BILAN_BUGS.md](./BILAN_BUGS.md) sont historiques ; elles ne constituent pas des tâches
backend ouvertes.

## Corrections apportées

- **Rôle PostgreSQL applicatif :** le script
  [provision_app_role.sql](../scripts/provision_app_role.sql) crée un rôle sans privilèges
  superutilisateur, sans propriété des tables et sans `BYPASSRLS`. Il invite à saisir le mot de
  passe et configure les droits DML sur les objets existants ainsi que les privilèges par défaut
  pour les objets des prochaines migrations. Les instructions sont dans
  [SCHEMA_BASE.md](./SCHEMA_BASE.md).
- **Contexte RLS et pool :** le backend conserve `set_config(..., false)` et réécrit le contexte à
  chaque emprunt, y compris par une valeur vide sans organisation. `true` n'est pas approprié à
  cette initialisation, qui peut précéder la transaction et dont le réglage expirerait alors avant
  les requêtes métier. Un test unitaire couvre les emprunts successifs ; un test PostgreSQL
  optionnel vérifie la réutilisation d'une connexion Hikari avec deux organisations puis sans
  contexte.
- **Références au fournisseur IA :** l'API documente maintenant Spring Boot → FastAPI → Groq.
  Les commentaires et les fixtures de tests backend sont génériques ou alignés sur Groq. Les
  références à Gemini dans le bilan historique sont conservées comme historique, et non comme
  documentation d'architecture actuelle.

## Vérifications PostgreSQL à effectuer

Les tests automatisés ne remplacent pas la validation d'un environnement PostgreSQL réel.
Avec une base de test dédiée et le rôle applicatif :

1. exécuter les migrations, puis `backend/scripts/provision_app_role.sql` ;
2. vérifier que Hibernate démarre avec `ddl-auto=validate` et que les opérations de lecture et
   d'écriture requises fonctionnent avec `projectmanager_app` ;
3. lancer `MultiOrganisationRlsPostgresTest` en configurant
   `RLS_TEST_DB_URL`, `RLS_TEST_DB_USERNAME` et `RLS_TEST_DB_PASSWORD`.

Le test PostgreSQL ne s'exécute pas si `RLS_TEST_DB_URL` est absent. N'utilisez pas une base de
production pour cette validation.
