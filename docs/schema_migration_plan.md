# Schema Migration Plan

## Current To Canonical Mapping

- `platform` -> `source_name`
- `apply_link` or `URL` -> `apply_url`
- `title` or `Job Title` -> `title`
- `company` or `Company` -> `company`
- `location` or `Location` -> `location`
- `experience` or `Experience` -> `experience_text`
- `posted_date` or `Posted Date` -> `posted_text`
- `scraped_at` or `Scraped At` -> `scraped_at`

## Canonical Tables

- `source_policies`
- `queue_tasks`
- `jobs`
- `match_results`
- `feedback_events`

## Backfill Strategy

1. Read legacy excel rows from `AI_ML_Jobs_Real.xlsx`.
2. Build `JobCanonical` objects and derive `dedupe_key`.
3. Upsert into `jobs` table.
4. Re-run ranking for existing candidate profiles.

## Compatibility Notes

- Keep legacy scripts runnable during transition.
- Use `continuous_job_agent.py` as single orchestrator entrypoint.
- Treat missing fields as `Unknown` and score with lower confidence.
