# Scout — commandes du projet. `just` seul affiche la liste.
set windows-shell := ["pwsh.exe", "-NoLogo", "-NoProfile", "-Command"]

default:
    @just --list

# Installe toutes les dépendances (Python + front)
install:
    cd apps/api && uv sync
    pnpm install

# Lance API + worker + front (http://localhost:3000)
dev:
    uv run --project apps/api python scripts/dev.py

# API seule (http://127.0.0.1:8000/docs)
api:
    uv run --project apps/api python scripts/dev.py api

# Worker de traitement vidéo seul
worker:
    uv run --project apps/api python scripts/dev.py worker

# Front seul
web:
    uv run --project apps/api python scripts/dev.py web

# Tous les tests et vérifications
test: test-api test-web

test-api:
    cd apps/api && uv run ruff check . && uv run ruff format --check . && uv run pytest

test-web:
    cd apps/web && pnpm typecheck && pnpm lint && pnpm format:check

# Formate tout le code
fmt:
    cd apps/api && uv run ruff check --fix . && uv run ruff format .
    cd apps/web && pnpm format

# Affiche le matériel détecté
hardware:
    cd apps/api && uv run python -c "import json; from scout_api.hardware import detect_hardware; print(json.dumps(detect_hardware().to_dict(), indent=2, ensure_ascii=False))"
