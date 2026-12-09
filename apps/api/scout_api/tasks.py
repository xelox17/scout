"""File de tâches Huey sur SQLite (pas de Redis). Lancer le worker : `just worker`."""

from __future__ import annotations

import time

from huey import SqliteHuey

from scout_api.config import get_settings
from scout_api.db import init_db
from scout_api.jobs import update_job
from scout_api.models import JobStatus

huey = SqliteHuey("scout", filename=str(get_settings().queue_path))
init_db()  # le worker peut démarrer avant l'API


@huey.task()
def demo_task(job_id: int, steps: int = 20, delay_s: float = 0.25) -> None:
    """Tâche factice : fait avancer une progression pour tester la chaîne worker -> SSE -> UI."""
    stages = ["ingest", "detect", "track", "teams"]
    update_job(job_id, status=JobStatus.running, progress=0.0, message="Démarrage")
    try:
        for i in range(1, steps + 1):
            time.sleep(delay_s)
            stage = stages[min(len(stages) - 1, (i - 1) * len(stages) // steps)]
            update_job(job_id, stage=stage, progress=i / steps, message=f"Étape {i}/{steps}")
        update_job(job_id, status=JobStatus.done, message="Terminé")
    except Exception as exc:  # la tâche ne doit jamais laisser un job « running » orphelin
        update_job(job_id, status=JobStatus.failed, message=str(exc))
        raise
