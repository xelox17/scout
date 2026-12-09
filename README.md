# Scout

Analyse vidéo de matchs de football amateur, **100 % locale et gratuite**.
On téléverse un match filmé avec une seule caméra, on indique le numéro du joueur :
Scout le retrouve, le suit, recadre sur lui en 9:16, repère ses actions, calcule ses stats et pré-monte un reel.

> État : **étape 0 (socle)**. API, worker, base de données, design system et détection du matériel.
> Le traitement vidéo arrive à l'étape 1. Voir `docs/cadrage.html` et `CLAUDE.md`.

## Prérequis (une seule fois)

| Outil | Rôle | Installation (Windows) |
|---|---|---|
| Python 3.11+ | API et pipeline | [python.org](https://www.python.org/downloads/) |
| uv | Dépendances Python | `winget install astral-sh.uv` |
| Node.js 22+ | Front | `winget install OpenJS.NodeJS.LTS` |
| pnpm | Dépendances front | `corepack enable pnpm` |
| just | Commandes du projet | `uv tool install rust-just` |
| FFmpeg | Vidéo | `winget install Gyan.FFmpeg` |

Sur macOS : `brew install uv node just ffmpeg` puis `corepack enable pnpm`. Le `Makefile` fournit les mêmes commandes que le `justfile`.

Aucune clé d'API, aucun compte payant.

## Lancer

```bash
just install   # une fois
just dev       # API + worker + front
```

- Interface : http://localhost:3000
- Depuis l'iPhone (même Wi-Fi) : l'adresse `http://<ip-du-pc>:3000` s'affiche au lancement.
  Au premier lancement, Windows demande d'autoriser Node.js sur le réseau privé : accepter.
- Documentation de l'API : http://127.0.0.1:8000/docs

`Ctrl+C` arrête les trois services.

## Commandes

| Commande | Effet |
|---|---|
| `just dev` | API + worker + front |
| `just api` / `just worker` / `just web` | Un seul service |
| `just test` | ruff + pytest, puis TypeScript + ESLint + Prettier |
| `just fmt` | Formate tout le code |
| `just hardware` | Affiche le matériel détecté et le profil de traitement |

## Organisation

```
apps/
  api/                  FastAPI + SQLModel + Huey (Python, uv)
    scout_api/
      main.py           application FastAPI
      api/routes.py     routes HTTP et flux SSE de progression
      models.py         Player, Match, Track, Event, Clip, Reel, PlayerMatchStats, Job
      hardware.py       détection CUDA -> MPS -> CPU et profil de traitement
      tasks.py          file de tâches Huey (SQLite, pas de Redis)
      pipeline/         étapes idempotentes ingest -> reel
    tests/
  web/                  Next.js 16 + Tailwind 4 + shadcn/ui + Framer Motion
    src/app/globals.css tokens de design (source unique)
    src/app/design/     vitrine de tous les composants (/design)
config/events.toml      seuils des règles d'actions
data/                   base SQLite, vidéos, clips (hors Git)
docs/cadrage.html       document de cadrage
scripts/dev.py          lanceur des trois services
```

## Matériel

Scout détecte seul la carte graphique : NVIDIA (CUDA), sinon Apple Silicon (MPS), sinon processeur.
Sans GPU, il analyse moins d'images par seconde avec un modèle plus léger, et l'écran Réglages
conseille le notebook Colab/Kaggle (gratuit) pour un match complet.
Pour forcer un appareil : `SCOUT_DEVICE=cpu` (ou `cuda`, `mps`) dans un fichier `apps/api/.env`.

## Variables d'environnement (facultatives)

| Variable | Défaut | Rôle |
|---|---|---|
| `SCOUT_DATA_DIR` | `./data` | Dossier des vidéos, clips et de la base |
| `SCOUT_DEVICE` | `auto` | `auto`, `cpu`, `cuda` ou `mps` |
| `SCOUT_API_URL` (front) | `http://127.0.0.1:8000` | Adresse de l'API pour le proxy Next |

## Licences des dépendances

Toutes permissives : FastAPI, Pydantic, SQLModel, Huey, Next.js, Tailwind, Framer Motion, TanStack Query (MIT) ;
uvicorn (BSD) ; class-variance-authority (Apache 2.0) ; lucide (ISC).
FFmpeg est appelé comme programme externe (la version Windows de gyan.dev est sous GPL, sans effet sur le code de Scout).
