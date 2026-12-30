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
# Toutes les migrations, dans l'ordre (001, 004, 005, 006), puis le jeu de données de dev :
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
cp .env.example .env     # Configurer la base, AI_INTERNAL_API_KEY et les variables MAIL_* pour l'envoi réel
./mvnw spring-boot:run
```

Chaque machine ou environnement qui exécute le backend doit fournir sa propre configuration SMTP
(`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`). Pour les liens de
récupération de mot de passe, régler aussi `FRONTEND_URL` sur l'adresse du frontend accessible aux
utilisateurs : `localhost` ne fonctionne que sur la machine où tourne le navigateur.

### Accès depuis un autre PC sur le réseau local

Sur le PC qui héberge le projet, démarrer Vite en écoutant sur le réseau :

```bash
pnpm dev -- --host 0.0.0.0
```

Dans `backend/.env`, remplacer `<IP_DU_PC_SERVEUR>` par l'adresse LAN fixe ou réservée du PC serveur :

```dotenv
FRONTEND_URL=http://<IP_DU_PC_SERVEUR>:5173
CORS_ALLOWED_ORIGINS=http://<IP_DU_PC_SERVEUR>:5173
```

Le navigateur du second PC doit ouvrir exactement `http://<IP_DU_PC_SERVEUR>:5173`.
Autoriser le port 5173 dans le pare-feu du PC serveur. Ne pas utiliser `localhost` depuis le second PC.
Pour une exposition Internet, utiliser un nom de domaine HTTPS et configurer `COOKIE_SECURE=true`;
ne pas ouvrir le serveur de développement Vite à Internet.

### 4. Frontend

```bash
cp .env.example .env
pnpm install
pnpm dev                 # http://localhost:5173 (proxy /api → backend)
```

Voir aussi `INTEGRATION_GUIDE.md` et `backend/docs/API.md`.
