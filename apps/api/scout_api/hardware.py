"""Détection du matériel de calcul (CUDA -> MPS -> CPU) et profil de traitement adapté."""

from __future__ import annotations

import os
import platform
import shutil
from dataclasses import asdict, dataclass
from typing import Any, Literal

Device = Literal["cuda", "mps", "cpu"]


@dataclass(frozen=True)
class ProcessingProfile:
    """Réglages du pipeline selon la puissance disponible."""

    detector_variant: str  # variante RF-DETR (toutes en Apache 2.0)
    analysis_fps: int  # images analysées par seconde de vidéo
    batch_size: int
    ball_slicing: bool  # analyse par tuiles pour le ballon (coûteuse)
    # Estimation grossière, à remplacer par une mesure réelle à l'étape 1.
    est_minutes_per_match_minute: float


PROFILES: dict[Device, ProcessingProfile] = {
    "cuda": ProcessingProfile("rfdetr-base", 25, 16, True, 1.0),
    "mps": ProcessingProfile("rfdetr-small", 10, 8, True, 2.5),
    "cpu": ProcessingProfile("rfdetr-nano", 5, 2, False, 8.0),
}


@dataclass(frozen=True)
class HardwareInfo:
    device: Device
    device_name: str
    gpu_memory_gb: float | None
    torch_installed: bool
    torch_version: str | None
    ffmpeg_available: bool
    cpu_count: int
    platform: str
    requested: str
    profile: ProcessingProfile
    recommend_cloud: bool  # CPU seul : Colab/Kaggle conseillés pour un match complet

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def _detect_torch(requested: str) -> tuple[Device, str, float | None, bool, str | None]:
    try:
        import torch  # type: ignore[import-not-found]
    except ImportError:
        return "cpu", platform.processor() or "CPU", None, False, None

    version = str(torch.__version__)
    cuda_ok = torch.cuda.is_available()
    mps_ok = bool(getattr(torch.backends, "mps", None) and torch.backends.mps.is_available())

    if requested in ("auto", "cuda") and cuda_ok:
        props = torch.cuda.get_device_properties(0)
        return "cuda", props.name, round(props.total_memory / 1024**3, 1), True, version
    if requested in ("auto", "mps") and mps_ok:
        return "mps", "Apple Silicon (MPS)", None, True, version
    return "cpu", platform.processor() or "CPU", None, True, version


def detect_hardware(requested: str = "auto") -> HardwareInfo:
    device, name, mem, has_torch, torch_version = _detect_torch(requested)
    return HardwareInfo(
        device=device,
        device_name=name,
        gpu_memory_gb=mem,
        torch_installed=has_torch,
        torch_version=torch_version,
        ffmpeg_available=shutil.which("ffmpeg") is not None,
        cpu_count=os.cpu_count() or 1,
        platform=f"{platform.system()} {platform.release()}",
        requested=requested,
        profile=PROFILES[device],
        recommend_cloud=device == "cpu",
    )
