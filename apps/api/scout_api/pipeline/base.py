"""Socle du pipeline : chaque étape est idempotente et écrit son résultat sur disque.

Une étape terminée laisse un marqueur `stages/<nom>.done.json` dans le dossier du match.
Si le marqueur existe, l'étape est sautée (sauf `force=True`). On peut donc interrompre
le traitement et le reprendre, ou relancer une seule étape.
"""

from __future__ import annotations

import json
from abc import ABC, abstractmethod
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from scout_api.hardware import ProcessingProfile

# Ordre officiel des étapes (implémentées au fil des étapes du projet).
STAGE_ORDER = [
    "ingest",
    "detect",
    "track",
    "teams",
    "identify",
    "pitch",
    "events",
    "stats",
    "clips",
    "reel",
]

ProgressFn = Callable[[float, str | None], None]


@dataclass
class StageContext:
    match_id: int
    match_dir: Path
    profile: ProcessingProfile
    config: dict[str, Any]

    @property
    def stages_dir(self) -> Path:
        return self.match_dir / "stages"


class Stage(ABC):
    name: str

    def marker(self, ctx: StageContext) -> Path:
        return ctx.stages_dir / f"{self.name}.done.json"

    def is_done(self, ctx: StageContext) -> bool:
        return self.marker(ctx).exists()

    @abstractmethod
    def run(self, ctx: StageContext, progress: ProgressFn) -> dict[str, Any]:
        """Exécute l'étape et renvoie un résumé (chemins produits, compteurs…)."""

    def execute(
        self, ctx: StageContext, progress: ProgressFn, force: bool = False
    ) -> dict[str, Any]:
        if self.is_done(ctx) and not force:
            return json.loads(self.marker(ctx).read_text(encoding="utf-8"))
        ctx.stages_dir.mkdir(parents=True, exist_ok=True)
        summary = self.run(ctx, progress)
        record = {"stage": self.name, "finished_at": datetime.now(UTC).isoformat(), **summary}
        # Écriture atomique : le marqueur n'existe que si l'étape est allée au bout.
        tmp = self.marker(ctx).with_suffix(".tmp")
        tmp.write_text(json.dumps(record, indent=2), encoding="utf-8")
        tmp.replace(self.marker(ctx))
        return record
