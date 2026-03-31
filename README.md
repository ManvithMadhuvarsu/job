# job

Collection of job-focused projects and automation utilities in a single workspace.

## Included Components

- `real_job_extractor_complete.py`: extracts AI/ML jobs and writes a spreadsheet output
- `auto_scheduler.py`: runs extraction in a recurring schedule
- `ai_model/`: resume parsing/matching utilities
- `app/`: web app (backend + frontend) for job workflows
- `jobcomic-complete/`: mobile/full-stack job assistant application

## Quick Start

### Python utilities

```bash
pip install -r requirements_ai.txt
python real_job_extractor_complete.py
```

### Scheduler

```bash
python auto_scheduler.py
```

## Notes

- Generated outputs, logs, caches, and dependency folders are ignored from git.
- Keep `.env` files local and use `.env.example` templates where available.

