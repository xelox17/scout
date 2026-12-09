"""Détection du matériel avec un faux module torch (pas besoin de GPU pour tester)."""

import sys
import types

import pytest

from scout_api.hardware import PROFILES, detect_hardware


def _fake_torch(cuda: bool, mps: bool) -> types.ModuleType:
    torch = types.ModuleType("torch")
    torch.__version__ = "9.9.9"
    props = types.SimpleNamespace(name="NVIDIA GeForce RTX 3060", total_memory=12 * 1024**3)
    torch.cuda = types.SimpleNamespace(
        is_available=lambda: cuda, get_device_properties=lambda _i: props
    )
    torch.backends = types.SimpleNamespace(mps=types.SimpleNamespace(is_available=lambda: mps))
    return torch


@pytest.fixture
def fake_torch(monkeypatch):
    def install(cuda: bool = False, mps: bool = False):
        monkeypatch.setitem(sys.modules, "torch", _fake_torch(cuda, mps))

    return install


def test_without_torch_falls_back_to_cpu(monkeypatch):
    monkeypatch.setitem(sys.modules, "torch", None)  # import torch -> ImportError
    info = detect_hardware()
    assert info.device == "cpu"
    assert info.torch_installed is False
    assert info.recommend_cloud is True
    assert info.profile == PROFILES["cpu"]


def test_cuda_preferred(fake_torch):
    fake_torch(cuda=True, mps=True)
    info = detect_hardware()
    assert info.device == "cuda"
    assert info.gpu_memory_gb == 12.0
    assert info.profile.analysis_fps > PROFILES["cpu"].analysis_fps
    assert info.recommend_cloud is False


def test_mps_when_no_cuda(fake_torch):
    fake_torch(cuda=False, mps=True)
    assert detect_hardware().device == "mps"


def test_forced_cpu_ignores_gpu(fake_torch):
    fake_torch(cuda=True)
    assert detect_hardware("cpu").device == "cpu"
