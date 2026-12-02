# \# Gestion Suivis — ProjectManager SaaS

# 

# Plateforme SaaS de gestion de projets et d'équipes.

# 

# \## Architecture du projet

# 

# Ce projet est composé de 3 parties :

# 

# 1\. \*\*Frontend (React / TypeScript)\*\* : Interface utilisateur (Dashboard, Projets, Activités, Assistant IA).

# 2\. \*\*Backend (Java / Spring Boot)\*\* : API REST, authentification JWT, gestion des données et proxy vers le service IA.

# 3\. \*\*Service IA (Python / FastAPI)\*\* : Micro-service dédié à l'intelligence artificielle (Groq).

# 

# Flux de données :

# Frontend (React) → Backend (Spring Boot) → Service IA (FastAPI) → Groq API

# 

# \## Prérequis pour lancer le projet complet

# 

# \- Node.js (pnpm)

# \- Java 21 (Temurin)

# \- PostgreSQL 17

# \- Python 3.12

# 

# \## Lancer le projet en local

# 

# \### 1. Base de données

# 

# ```bash

# psql -U postgres -c "CREATE DATABASE projectmanager;"
# 
# psql -U postgres -d projectmanager -v ON_ERROR_STOP=1 -f ProjectManager_SaaS_Database/database/migrations/20260930_001_projectmanager_initial_schema.sql
# 
# psql -U postgres -d projectmanager -v ON_ERROR_STOP=1 -f ProjectManager_SaaS_Database/database/migrations/20261104_004_add_start_date_to_activities.sql
# 
# psql -U postgres -d projectmanager -v ON_ERROR_STOP=1 -f ProjectManager_SaaS_Database/database/migrations/20261130_005_add_super_admin_role.sql
# 
# psql -U postgres -d projectmanager -v ON_ERROR_STOP=1 -f ProjectManager_SaaS_Database/database/migrations/20261130_006_platform_billing_password_reset.sql
# 
# psql -U postgres -d projectmanager -v ON_ERROR_STOP=1 -f ProjectManager_SaaS_Database/database/seeds/20260930_002_projectmanager_dev_seed.sql
# 
# psql -U postgres -d projectmanager -v app_password=MOT_DE_PASSE -f ProjectManager_SaaS_Database/database/roles/create_app_role.sql

