"""Mise à jour de la progression des tâches, partagée par le worker et l'API."""

from __future__ import annotations

from datetime import UTC, datetime

from sqlmodel import Session

from scout_api.db import get_engine
from scout_api.models import Job, JobStatus


def update_job(
    job_id: int,
    *,
    status: JobStatus | None = None,
    stage: str | None = None,
    progress: float | None = None,
    message: str | None = None,
) -> Job:
    with Session(get_engine()) as session:
        job = session.get(Job, job_id)
        if job is None:
            raise LookupError(f"job {job_id} not found")
        if status is not None:
            job.status = status
        if stage is not None:
            job.stage = stage
        if progress is not None:
            job.progress = max(0.0, min(1.0, progress))
        if message is not None:
            job.message = message
        job.updated_at = datetime.now(UTC)
        session.add(job)
        session.commit()
        session.refresh(job)
        return job
