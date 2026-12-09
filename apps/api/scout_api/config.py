"""Configuration de l'application, lue depuis les variables d'environnement SCOUT_*."""

from __future__ import annotations

import tomllib
from functools import lru_cache
from pathlib import Path
from typing import Any, Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

# apps/api/scout_api/config.py -> racine du dépôt
REPO_ROOT = Path(__file__).resolve().parents[3]

DevicePreference = Literal["auto", "cpu", "cuda", "mps"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="SCOUT_", env_file=".env", extra="ignore")

    data_dir: Path = REPO_ROOT / "data"
    events_config: Path = REPO_ROOT / "config" / "events.toml"
    # "auto" : CUDA, sinon MPS, sinon CPU. Sans torch installé, on retombe toujours sur CPU.
    device: DevicePreference = "auto"
    # Origines autorisées à appeler l'API directement (le front passe normalement par son proxy).
    cors_origins: list[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    @property
    def db_path(self) -> Path:
        return self.data_dir / "scout.db"

    @property
    def queue_path(self) -> Path:
        return self.data_dir / "queue.db"

    @property
    def matches_dir(self) -> Path:
        return self.data_dir / "matches"

    @property
    def uploads_dir(self) -> Path:
        return self.data_dir / "uploads"

    def ensure_dirs(self) -> None:
        for d in (self.data_dir, self.matches_dir, self.uploads_dir, self.data_dir / "models"):
            d.mkdir(parents=True, exist_ok=True)

    def load_event_thresholds(self) -> dict[str, Any]:
        with self.events_config.open("rb") as f:
            return tomllib.load(f)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.ensure_dirs()
    return settings
