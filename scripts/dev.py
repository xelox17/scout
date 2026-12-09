"""Lance l'API, le worker et le front ensemble, sorties préfixées. Ctrl+C arrête tout.

Usage : python scripts/dev.py [api|worker|web ...]   (par défaut : les trois)
"""

from __future__ import annotations

import contextlib
import os
import shutil
import signal
import socket
import subprocess
import sys
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
API_DIR = ROOT / "apps" / "api"
WEB_DIR = ROOT / "apps" / "web"
WIN = os.name == "nt"

COLORS = {"api": "\033[34m", "worker": "\033[35m", "web": "\033[36m"}
RESET = "\033[0m"


def _uv() -> str:
    return shutil.which("uv") or "uv"


def _pnpm() -> str:
    return shutil.which("pnpm") or "pnpm"


SERVICES: dict[str, tuple[list[str], Path]] = {
    "api": (
        [_uv(), "run", "uvicorn", "scout_api.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000"],
        API_DIR,
    ),
    # Threads (pas de fork sous Windows) ; 2 workers suffisent, le calcul lourd est dans la tâche.
    "worker": ([_uv(), "run", "huey_consumer", "scout_api.tasks.huey", "-k", "thread", "-w", "2"], API_DIR),
    "web": ([_pnpm(), "dev"], WEB_DIR),
}


def _lan_ip() -> str | None:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))  # aucun paquet n'est envoyé
            return s.getsockname()[0]
    except OSError:
        return None


def _pipe(name: str, proc: subprocess.Popen[bytes]) -> None:
    color = COLORS.get(name, "")
    assert proc.stdout is not None
    for raw in iter(proc.stdout.readline, b""):
        line = raw.decode("utf-8", errors="replace").rstrip()
        # Ne jamais lever d'exception ici : un tube non lu finirait par bloquer le service.
        with contextlib.suppress(OSError, UnicodeError, ValueError):
            print(f"{color}{name:>6}{RESET} │ {line}", flush=True)


def main() -> int:
    names = sys.argv[1:] or list(SERVICES)
    # Console Windows en cp1252 : forcer l'UTF-8 pour les accents et les traits.
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[union-attr]
    if WIN:
        os.system("")  # active les couleurs ANSI dans la console Windows
    env = {**os.environ, "PYTHONUNBUFFERED": "1", "FORCE_COLOR": "1"}
    procs: list[tuple[str, subprocess.Popen[bytes]]] = []
    for name in names:
        cmd, cwd = SERVICES[name]
        kwargs: dict = (
            {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if WIN else {"start_new_session": True}
        )
        p = subprocess.Popen(
            cmd, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, **kwargs
        )
        procs.append((name, p))
        threading.Thread(target=_pipe, args=(name, p), daemon=True).start()

    if "web" in names:
        ip = _lan_ip()
        print(
            "\n  Scout : http://localhost:3000" + (f"   ·   iPhone : http://{ip}:3000" if ip else "") + "\n"
        )

    try:
        while all(p.poll() is None for _, p in procs):
            threading.Event().wait(0.5)
        dead = [n for n, p in procs if p.poll() is not None]
        print(f"\nService arrêté : {', '.join(dead)}. Arrêt des autres.")
        return 1
    except KeyboardInterrupt:
        print("\nArrêt…")
        return 0
    finally:
        for _, p in procs:
            if p.poll() is None:
                if WIN:
                    # taskkill /T arrête aussi les processus enfants (node, reloader uvicorn).
                    subprocess.run(
                        ["taskkill", "/F", "/T", "/PID", str(p.pid)], check=False, capture_output=True
                    )
                else:
                    os.killpg(p.pid, signal.SIGTERM)


if __name__ == "__main__":
    sys.exit(main())
