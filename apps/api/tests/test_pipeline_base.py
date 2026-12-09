from scout_api.hardware import PROFILES
from scout_api.pipeline.base import STAGE_ORDER, Stage, StageContext


class CountingStage(Stage):
    name = "ingest"

    def __init__(self):
        self.calls = 0

    def run(self, ctx, progress):
        self.calls += 1
        progress(1.0, None)
        return {"chunks": 6}


def test_stage_is_idempotent_and_resumable(tmp_path):
    ctx = StageContext(match_id=1, match_dir=tmp_path, profile=PROFILES["cpu"], config={})
    stage = CountingStage()
    first = stage.execute(ctx, lambda p, m: None)
    second = stage.execute(ctx, lambda p, m: None)
    assert stage.calls == 1
    assert first["chunks"] == second["chunks"] == 6
    stage.execute(ctx, lambda p, m: None, force=True)
    assert stage.calls == 2


def test_stage_order():
    assert STAGE_ORDER[0] == "ingest" and STAGE_ORDER[-1] == "reel"
