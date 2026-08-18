# TPManager - Système de Gestion des TP

## Vue d'ensemble
TPManager est une application web complète pour la gestion des notes et présences en travaux pratiques dans un établissement d'enseignement supérieur.

## Technologies utilisées

### Backend
- **FastAPI** - Framework web moderne et rapide
- **PostgreSQL** - Base de données relationnelle
- **SQLAlchemy 2.0** - ORM Python
- **Alembic** - Migrations de base de données
- **JWT** - Authentification par tokens
- **Pydantic v2** - Validation des données

### Frontend
- **React 18** - Framework JavaScript
- **TypeScript** - Typage statique
- **Tailwind CSS** - Framework CSS utilitaire
- **Zustand** - Gestion d'état
- **React Router** - Routage côté client
- **Axios** - Client HTTP

## Installation et démarrage

### Prérequis
- Docker et Docker Compose
- Node.js 18+ (pour le développement local)
- Python 3.11+ (pour le développement local)

### Démarrage rapide avec Docker

1. **Cloner le projet**
```bash
git clone <repository-url>
cd tpmanager-fullstack
```

2. **Configurer l'environnement**
```bash
# Backend
cp backend/.env.example backend/.env
# Modifier les variables si nécessaire

# Frontend
cp frontend/.env.example frontend/.env
```

3. **Démarrer tous les services**
```bash
npm run dev
```

Cette commande démarrera :
- PostgreSQL sur le port 5432
- Backend API sur http://localhost:8000
- Frontend sur http://localhost:3000

4. **Initialiser la base de données**
```bash
# Dans un nouveau terminal
npm run db:setup
```

### Développement local (sans Docker)

#### Backend
```bash
cd backend

# Installer les dépendances
pip install -r requirements.txt

# Démarrer PostgreSQL (via Docker ou installation locale)
docker run -d --name postgres-tpmanager \
  -e POSTGRES_DB=tpmanager_db \
  -e POSTGRES_USER=tpmanager \
  -e POSTGRES_PASSWORD=tpmanager123 \
  -p 5432:5432 postgres:15

# Configurer les variables d'environnement
cp .env.example .env

# Appliquer les migrations
alembic upgrade head

# Démarrer le serveur
python run.py
```

#### Frontend
```bash
cd frontend

# Installer les dépendances
npm install

# Démarrer le serveur de développement
npm run dev
```

## Structure du projet

```
tpmanager-fullstack/
├── backend/                 # API FastAPI
│   ├── app/
│   │   ├── api/v1/         # Endpoints API
│   │   ├── core/           # Configuration et sécurité
│   │   ├── models/         # Modèles SQLAlchemy
│   │   ├── schemas/        # Schémas Pydantic
│   │   └── services/       # Logique métier
│   ├── alembic/            # Migrations de base de données
│   ├── tests/              # Tests backend
│   └── requirements.txt    # Dépendances Python
├── frontend/               # Application React
│   ├── src/
│   │   ├── components/     # Composants réutilisables
│   │   ├── pages/          # Pages de l'application
│   │   ├── services/       # Services API
│   │   ├── stores/         # Gestion d'état Zustand
│   │   └── types/          # Types TypeScript
│   └── package.json        # Dépendances Node.js
└── docker-compose.yml      # Configuration Docker
```

## API Endpoints

### Authentification
- `POST /api/v1/auth/login` - Connexion utilisateur
- `GET /api/v1/auth/me` - Profil utilisateur
- `POST /api/v1/auth/refresh` - Renouvellement du token

### Administration
- `GET /api/v1/admin/dashboard` - Tableau de bord admin
- `GET /api/v1/admin/users` - Liste des utilisateurs
- `POST /api/v1/admin/users` - Création d'utilisateur

### Enseignant
- `GET /api/v1/teacher/dashboard` - Tableau de bord enseignant
- `GET /api/v1/teacher/filieres` - Liste des filières
- `GET /api/v1/teacher/filieres/{id}/semestres` - Semestres par filière
- `GET /api/v1/teacher/semestres/{id}/modules` - Modules par semestre
- `GET /api/v1/teacher/modules/{id}/groupes` - Groupes par module

## Base de données

Le système utilise une hiérarchie de données structurée :

```
Filière → Semestre → Module → Groupe → Étudiants
                                  ├── Présences
                                  └── Notes
```

### Modèles principaux
- **Users** - Utilisateurs (admin/enseignants)
- **Filieres** - Filières d'étude
- **Semestres** - Semestres par filière
- **Modules** - Modules par semestre
- **Groupes** - Groupes TP par module
- **Etudiants** - Étudiants par groupe
- **Presences** - Présences par séance
- **Notes** - Notes par évaluation

## Scripts utiles

```bash
# Développement
npm run dev                 # Démarrer tous les services
npm run backend:dev         # Backend uniquement
npm run frontend:dev        # Frontend uniquement

# Base de données
npm run db:setup           # Initialiser la DB
npm run db:migration       # Créer une migration

# Docker
npm run build              # Construire les images
npm run down               # Arrêter les services
npm run logs               # Voir les logs

# Tests
npm run test:backend       # Tests backend
npm run test:frontend      # Tests frontend
```

## Fonctionnalités actuelles

### ✅ Implémenté
- Architecture backend FastAPI avec modèles de base
- Authentification JWT
- Interface React avec routing
- Composants de base (Login, Layout, Dashboard)
- Navigation hiérarchique (Filière → Semestre → Module → Groupe)
- Configuration Docker complète

### 🚧 À implémenter
- CRUD complet pour toutes les entités
- Interface de saisie des présences/notes
- Import Excel des étudiants
- Export PDF/Excel des rapports
- Validation des données côté frontend
- Tests automatisés
- Interface d'administration complète

## Contribution

1. Créer une branche pour la fonctionnalité
2. Développer et tester localement
3. Soumettre une pull request

## Licence

MIT License - voir le fichier LICENSE pour plus de détails.