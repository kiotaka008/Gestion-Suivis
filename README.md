# Gestion Suivis — ProjectManager SaaS

Plateforme SaaS de gestion de projets et d'équipes.

## Architecture

1. **Frontend (React / TypeScript)** : tableau de bord, projets, activités, rapports, assistant IA.
2. **Backend (Java / Spring Boot)** : API REST, authentification (cookie JWT + CSRF), données, et seul point d'accès au service IA.
3. **Service IA (Python / FastAPI)** : micro-service IA (Groq, ou mode démo `USE_MOCK=true`).

Flux : Frontend → Backend (port 3000) → Service IA (port 8000) → Groq.
Le frontend n'appelle jamais le service IA directement.

## Prérequis

Node.js (pnpm), Java 21, PostgreSQL 17, Python 3.12.

## Lancer le projet en local

### 1. Base de données

```bash
psql -U postgres -c "CREATE DATABASE projectmanager;"
cd ProjectManager_SaaS_Database/database
# Toutes les migrations, dans l'ordre (001, 004, 005, 006, 007), puis le jeu de données de dev :
for f in migrations/*.sql seeds/*.sql; do psql -U postgres -d projectmanager -v ON_ERROR_STOP=1 -f "$f"; done
psql -U postgres -d projectmanager -v app_password=MOT_DE_PASSE -f roles/create_app_role.sql
```

Le backend vérifie le schéma au démarrage (`ddl-auto=validate`) : une migration manquante l'empêche de démarrer.

### 2. Service IA

```bash
cd ai
cp .env.example .env     # renseigner INTERNAL_API_KEY ; GROQ_API_KEY et USE_MOCK=false pour une vraie IA
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

### 3. Backend

```bash
cd backend
cp .env.example .env     # AI_INTERNAL_API_KEY = même valeur que INTERNAL_API_KEY du service IA
./mvnw spring-boot:run
```

### 4. Frontend

```bash
cp .env.example .env
pnpm install
pnpm dev                 # http://localhost:5173 (proxy /api → backend)
```

Voir aussi `INTEGRATION_GUIDE.md` et `backend/docs/API.md`.
