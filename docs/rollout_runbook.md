# Rollout Runbook

## Stages

1. Canary sources (10-20 sources, hourly).
2. Parallel run with legacy extractor for 3-5 days.
3. Compare freshness, dedupe ratio, and broken link rates.
4. Cut over to queue scheduler and API endpoints.
5. Keep rollback command for legacy scheduler.

## Validation Checklist

- Queue backlog does not grow unbounded.
- Dead-letter task ratio remains within acceptable threshold.
- Duplicate ratio remains below target.
- Top match quality manually spot-checked daily.

## Rollback

- Stop orchestrator.
- Restart legacy scripts:
  - `python real_job_extractor_complete.py`
  - `python auto_scheduler.py`
- Preserve `job_agent.db` for forensic analysis.
