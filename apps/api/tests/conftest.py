"""Chaque session de tests utilise un dossier data/ temporaire, jamais le vrai."""

import os
import tempfile
from pathlib import Path

_TMP = Path(tempfile.mkdtemp(prefix="scout-test-"))
os.environ["SCOUT_DATA_DIR"] = str(_TMP)
os.environ["SCOUT_DEVICE"] = "auto"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402


@pytest.fixture(scope="session")
def client() -> TestClient:
    from scout_api.main import app
    from scout_api.tasks import huey

    huey.immediate = True  # les tâches s'exécutent dans le processus de test
    with TestClient(app) as c:
        yield c


@pytest.fixture
def data_dir() -> Path:
    return _TMP
