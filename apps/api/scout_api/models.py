"""Modèles SQLModel. Les données image par image vont en Parquet, pas ici."""

from __future__ import annotations

from datetime import UTC, date, datetime
from enum import StrEnum

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


def _now() -> datetime:
    return datetime.now(UTC)


class MatchStatus(StrEnum):
    uploading = "uploading"
    queued = "queued"
    processing = "processing"
    awaiting_confirmation = "awaiting_confirmation"
    ready = "ready"
    failed = "failed"


class EventType(StrEnum):
    touch = "touche"
    pass_ = "passe"
    dribble = "dribble"
    shot = "tir"
    goal = "but"
    acceleration = "acceleration"
    recovery = "recuperation"


class EventStatus(StrEnum):
    pending = "a_valider"
    validated = "valide"
    rejected = "rejete"


class JobStatus(StrEnum):
    queued = "queued"
    running = "running"
    done = "done"
    failed = "failed"


class Player(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    name: str
    number: int
    position: str | None = None
    club: str | None = None
    shirt_color: str | None = None  # hex, ex. "#1D4ED8"
    shorts_color: str | None = None
    photo_path: str | None = None
    created_at: datetime = Field(default_factory=_now)


class Match(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    player_id: int | None = Field(default=None, foreign_key="player.id")
    played_on: date | None = None
    opponent: str | None = None
    competition: str | None = None
    video_path: str | None = None  # relatif à data_dir
    duration_s: float | None = None
    fps: float | None = None
    width: int | None = None
    height: int | None = None
    status: MatchStatus = MatchStatus.uploading
    current_stage: str | None = None
    progress: float = 0.0  # 0..1, toutes étapes confondues
    created_at: datetime = Field(default_factory=_now)


class Track(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    match_id: int = Field(foreign_key="match.id", index=True)
    track_id: int  # identifiant ByteTrack dans le match
    team: int | None = None  # 0, 1 ; -1 = arbitre
    number_read: int | None = None
    number_confidence: float | None = None
    is_target: bool = False  # trace confirmée comme étant le joueur suivi


class Event(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    match_id: int = Field(foreign_key="match.id", index=True)
    player_id: int | None = Field(default=None, foreign_key="player.id")
    type: EventType
    start_s: float
    end_s: float
    confidence: float = 0.0
    status: EventStatus = EventStatus.pending
    note: str | None = None
    extra: dict = Field(default_factory=dict, sa_column=Column(JSON))

    @property
    def timecode(self) -> str:
        m, s = divmod(int(self.start_s), 60)
        return f"{m:02d}:{s:02d}"


class Clip(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    event_id: int = Field(foreign_key="event.id", index=True)
    path: str
    aspect: str = "16:9"  # ou "9:16"
    duration_s: float


class Reel(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    player_id: int = Field(foreign_key="player.id")
    match_ids: list[int] = Field(default_factory=list, sa_column=Column(JSON))
    clip_ids: list[int] = Field(default_factory=list, sa_column=Column(JSON))  # ordre du montage
    music_path: str | None = None
    output_path: str | None = None
    created_at: datetime = Field(default_factory=_now)


class PlayerMatchStats(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    player_id: int = Field(foreign_key="player.id")
    match_id: int = Field(foreign_key="match.id", index=True)
    distance_m: float | None = None
    sprints: int | None = None
    max_speed_kmh: float | None = None
    touches: int | None = None
    passes: int | None = None
    shots: int | None = None
    heatmap: list[list[float]] | None = Field(default=None, sa_column=Column(JSON))


class Job(SQLModel, table=True):
    """Tâche de fond suivie en temps réel (pipeline, export…)."""

    id: int | None = Field(default=None, primary_key=True)
    kind: str
    match_id: int | None = Field(default=None, foreign_key="match.id")
    status: JobStatus = JobStatus.queued
    stage: str | None = None
    progress: float = 0.0
    message: str | None = None
    created_at: datetime = Field(default_factory=_now)
    updated_at: datetime = Field(default_factory=_now)
