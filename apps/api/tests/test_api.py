import json

from sqlmodel import Session, select


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_database_created_with_all_tables(client, data_dir):
    from scout_api.db import get_engine
    from scout_api.models import Event, Match, Player

    assert (data_dir / "scout.db").exists()
    with Session(get_engine()) as s:
        player = Player(name="Malek", number=10, club="AS Monastir", shirt_color="#FFFFFF")
        s.add(player)
        s.commit()
        match = Match(player_id=player.id, opponent="Test FC")
        s.add(match)
        s.commit()
        ev = Event(match_id=match.id, player_id=player.id, type="tir", start_s=754.4, end_s=756.0)
        s.add(ev)
        s.commit()
        assert ev.timecode == "12:34"
        assert ev.status == "a_valider"
        assert s.exec(select(Player)).first().name == "Malek"


def test_hardware_endpoint(client):
    r = client.get("/system/hardware")
    assert r.status_code == 200
    body = r.json()
    assert body["device"] in {"cuda", "mps", "cpu"}
    assert body["profile"]["analysis_fps"] > 0


def test_settings_expose_event_thresholds(client):
    body = client.get("/settings").json()
    assert body["event_thresholds"]["acceleration"]["min_duration_s"] == 1.0


def test_demo_job_runs_and_streams_progress(client):
    r = client.post("/jobs/demo", json={"steps": 4, "delay_s": 0})
    assert r.status_code == 201
    job = r.json()
    # Mode immédiat : la tâche est déjà terminée
    assert job["status"] == "done"
    assert job["progress"] == 1.0

    with client.stream("GET", f"/jobs/{job['id']}/events") as resp:
        assert resp.headers["content-type"].startswith("text/event-stream")
        lines = [ln for ln in resp.iter_lines() if ln.startswith("data:")]
    last = json.loads(lines[-1].removeprefix("data:").strip())
    assert last["status"] == "done"


def test_unknown_job_is_404(client):
    assert client.get("/jobs/999999").status_code == 404
    assert client.get("/jobs/999999/events").status_code == 404
