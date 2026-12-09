"""Routes HTTP du socle : santé, matériel, réglages, tâches et flux de progression (SSE)."""

from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from scout_api import __version__
from scout_api.config import get_settings
from scout_api.db import get_engine, get_session
from scout_api.hardware import detect_hardware
from scout_api.models import Job, JobStatus

router = APIRouter()

SessionDep = Annotated[Session, Depends(get_session)]

TERMINAL = {JobStatus.done, JobStatus.failed}


@router.get("/health")
def health() -> dict:
    return {"status": "ok", "version": __version__}


@router.get("/system/hardware")
def hardware() -> dict:
    return detect_hardware(get_settings().device).to_dict()


@router.get("/settings")
def read_settings() -> dict:
    s = get_settings()
    return {
        "data_dir": str(s.data_dir),
        "device": s.device,
        "event_thresholds": s.load_event_thresholds(),
    }


class DemoJobIn(BaseModel):
    steps: int = Field(default=20, ge=1, le=200)
    delay_s: float = Field(default=0.25, ge=0.0, le=5.0)


@router.post("/jobs/demo", status_code=201)
def create_demo_job(body: DemoJobIn, session: SessionDep) -> Job:
    from scout_api.tasks import demo_task  # import tardif : évite d'ouvrir la file au démarrage

    job = Job(kind="demo")
    session.add(job)
    session.commit()
    session.refresh(job)
    demo_task(job.id, body.steps, body.delay_s)
    session.refresh(job)
    return job


@router.get("/jobs")
def list_jobs(session: SessionDep, limit: int = 20) -> list[Job]:
    return list(session.exec(select(Job).order_by(Job.id.desc()).limit(limit)))  # type: ignore[union-attr]


@router.get("/jobs/{job_id}")
def get_job(job_id: int, session: SessionDep) -> Job:
    job = session.get(Job, job_id)
    if job is None:
        raise HTTPException(404, "Tâche introuvable")
    return job


def _snapshot(job_id: int) -> dict | None:
    with Session(get_engine()) as session:
        job = session.get(Job, job_id)
        return None if job is None else job.model_dump(mode="json")


@router.get("/jobs/{job_id}/events")
async def job_events(job_id: int, request: Request) -> StreamingResponse:
    """Server-Sent Events : un message à chaque changement, fin quand la tâche est terminée.

    On interroge la base (le worker est un autre processus) toutes les 300 ms : simple et suffisant.
    """
    if _snapshot(job_id) is None:
        raise HTTPException(404, "Tâche introuvable")

    async def stream() -> AsyncIterator[str]:
        last: str | None = None
        idle = 0
        while not await request.is_disconnected():
            snap = await asyncio.to_thread(_snapshot, job_id)
            if snap is None:
                break
            payload = json.dumps(snap)
            if payload != last:
                last, idle = payload, 0
                yield f"event: progress\ndata: {payload}\n\n"
                if snap["status"] in TERMINAL:
                    break
            else:
                idle += 1
                if idle % 50 == 0:  # ~15 s : commentaire keep-alive pour les proxys
                    yield ": keep-alive\n\n"
            await asyncio.sleep(0.3)

    return StreamingResponse(
        stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )
