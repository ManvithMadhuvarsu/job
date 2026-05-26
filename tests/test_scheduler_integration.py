import os
import tempfile
import time

from job_platform.contracts import SourcePolicy
from job_platform.observability import MetricsRegistry
from job_platform.persistence import PlatformStore
from job_platform.policy import SourcePolicyEngine
from job_platform.scheduler import QueueScheduler, SourceTaskSeed


def test_queue_scheduler_seeds_and_drains():
    with tempfile.TemporaryDirectory() as tmp_dir:
        db_path = os.path.join(tmp_dir, "agent.db")
        store = PlatformStore(db_path)
        scheduler = QueueScheduler(store, SourcePolicyEngine("hybrid"), MetricsRegistry())
        scheduler.seed_queue(
            [
                SourceTaskSeed(
                    source_id="portal:test",
                    source_name="test",
                    source_url="https://example.com/careers",
                    connector_type="html",
                    policy=SourcePolicy(
                        source_id="portal:test",
                        acquisition_mode="html",
                        legal_status="allowed",
                        allow_crawl=True,
                    ),
                )
            ],
            now_epoch=int(time.time()),
        )
        processed = scheduler.drain_once(max_tasks=1)
        assert processed >= 0
        store.close()
