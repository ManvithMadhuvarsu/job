# SLO and SLA Definitions

## Freshness
- SLO: 80% of jobs from high-priority sources indexed within 120 minutes.

## Reliability
- SLO: task success ratio >= 95% per day.
- Dead-letter ratio <= 3%.

## Data Quality
- Duplicate ratio <= 8%.
- Broken apply-link ratio <= 5%.

## Cost Guardrails
- Source throttling if yield falls below threshold for 3 consecutive days.
- Queue depth alerts if processing lag exceeds 2 cycles.
