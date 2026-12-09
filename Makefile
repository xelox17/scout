# Équivalent du justfile pour qui a `make` (macOS, Linux). Sous Windows, utiliser `just`.
.PHONY: install dev api worker web test test-api test-web fmt hardware

install:
	cd apps/api && uv sync
	pnpm install

dev:
	uv run --project apps/api python scripts/dev.py

api:
	uv run --project apps/api python scripts/dev.py api

worker:
	uv run --project apps/api python scripts/dev.py worker

web:
	uv run --project apps/api python scripts/dev.py web

test: test-api test-web

test-api:
	cd apps/api && uv run ruff check . && uv run ruff format --check . && uv run pytest

test-web:
	cd apps/web && pnpm typecheck && pnpm lint && pnpm format:check

fmt:
	cd apps/api && uv run ruff check --fix . && uv run ruff format .
	cd apps/web && pnpm format

hardware:
	cd apps/api && uv run python -c "import json; from scout_api.hardware import detect_hardware; print(json.dumps(detect_hardware().to_dict(), indent=2, ensure_ascii=False))"
