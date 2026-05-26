"""Orchestrator for the modular continuous agentic job platform."""

from __future__ import annotations

import argparse
import json
import logging
import os
import threading
import time

from job_platform.agents import CompanyDiscoveryAgent, DirectATSSearchAgent, LocalAIMatchAgent
from job_platform.api import run_api_server
from job_platform.excel_export import export_jobs_to_excel
from job_platform.feedback import aggregate_feedback, propose_weight_adjustments
from job_platform.observability import MetricsRegistry, emit_slo_alert
from job_platform.persistence import PlatformStore
from job_platform.policy import SourcePolicyEngine
from job_platform.profile import build_candidate_profile
from job_platform.scheduler import SourceTaskSeed
from job_platform.security import RetentionPolicy, audit_event, load_secret

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CONFIG_PATH = os.path.join(SCRIPT_DIR, "job_search_config.json")
DEFAULT_DB_PATH = os.path.join(SCRIPT_DIR, "job_agent.db")
DEFAULT_LOG_PATH = os.path.join(SCRIPT_DIR, "job_agent.log")


def configure_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s - %(levelname)s - %(message)s",
        handlers=[logging.FileHandler(DEFAULT_LOG_PATH), logging.StreamHandler()],
    )


def load_config(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def build_source_seeds(config: dict, limit: int | None = None) -> list[SourceTaskSeed]:
    # Direct company ATS/public career APIs only. Job aggregators are intentionally excluded.
    return CompanyDiscoveryAgent().direct_ats_seeds(limit=limit)


def main() -> None:
    parser = argparse.ArgumentParser(description="Agentic Job Platform Orchestrator")
    parser.add_argument("--config", default=DEFAULT_CONFIG_PATH)
    parser.add_argument("--db", default=DEFAULT_DB_PATH)
    parser.add_argument("--resume", default=None)
    parser.add_argument("--preferences", default=None)
    parser.add_argument("--candidate-id", default="default-candidate")
    parser.add_argument("--interval-minutes", type=int, default=30)
    parser.add_argument("--drain-size", type=int, default=50)
    parser.add_argument("--source-limit", type=int, default=None)
    parser.add_argument("--embedding-top-k", type=int, default=40)
    parser.add_argument("--no-local-embeddings", action="store_true")
    parser.add_argument("--once", action="store_true")
    parser.add_argument("--serve-api", action="store_true")
    parser.add_argument("--api-host", default="127.0.0.1")
    parser.add_argument("--api-port", type=int, default=8080)
    parser.add_argument("--excel-output", default=os.path.join(SCRIPT_DIR, "jobs_last24h.xlsx"))
    args = parser.parse_args()

    configure_logging()
    load_secret("OPENAI_API_KEY", required=False)

    config = load_config(args.config)
    store = PlatformStore(args.db)
    metrics = MetricsRegistry()
    policy_engine = SourcePolicyEngine(legal_mode="hybrid")
    search_agent = DirectATSSearchAgent(store, policy_engine, metrics)

    profile = build_candidate_profile(
        candidate_id=args.candidate_id,
        config=config,
        resume_path=args.resume,
        preferences_path=args.preferences,
    )

    seeds = build_source_seeds(config, limit=args.source_limit)
    logging.info("Prepared %s direct company ATS source seeds", len(seeds))
    search_agent.seed(seeds)
    store.store_audit_log("seed_queue", "system", "all_sources", json.dumps({"count": len(seeds)}))

    retention = RetentionPolicy()
    logging.info(
        "Retention policy jobs=%s feedback=%s logs=%s",
        retention.jobs_days,
        retention.feedback_days,
        retention.logs_days,
    )

    match_agent = LocalAIMatchAgent(
        use_local_embeddings=not args.no_local_embeddings,
        embedding_top_k=args.embedding_top_k,
    )

    if args.serve_api:
        api_thread = threading.Thread(
            target=run_api_server,
            args=(store, lambda: profile, args.api_host, args.api_port),
            daemon=True,
        )
        api_thread.start()
        logging.info("Dashboard available at http://%s:%s/dashboard", args.api_host, args.api_port)

    while True:
        search_agent.seed(seeds)
        processed = search_agent.run_once(max_tasks=args.drain_size).processed
        jobs = []
        for row in store.list_jobs_last24h(limit=1000):
            from job_platform.contracts import JobCanonical

            jobs.append(
                JobCanonical(
                    source_id=row["source_id"],
                    source_name=row["source_name"],
                    external_id=row["external_id"],
                    title=row["title"],
                    company=row["company"],
                    location=row["location"],
                    employment_type=row["employment_type"],
                    compensation_text=row["compensation_text"],
                    experience_text=row["experience_text"],
                    posted_text=row["posted_text"],
                    description_text=row["description_text"],
                    apply_url=row["apply_url"],
                    raw_url=row["raw_url"],
                    scraped_at=row["scraped_at"],
                    quality_confidence=row["quality_confidence"] or 0.0,
                    dedupe_key=row["dedupe_key"],
                )
            )
        ranked = match_agent.score(profile, jobs)
        match_lookup = {}
        for item in ranked[:100]:
            store.store_match_result(item)
            match_lookup[item.dedupe_key] = item

        export_jobs_to_excel(args.excel_output, jobs, match_lookup)

        feedback_rows = store.list_feedback_events(limit=500)
        event_summary = aggregate_feedback([(row["event_type"], row["event_value"]) for row in feedback_rows])
        adjusted_weights = propose_weight_adjustments(match_agent.engine.weights, event_summary)
        match_agent.engine.weights = adjusted_weights
        match_agent.embedding_engine.weights = adjusted_weights
        emit_slo_alert("tasks_processed_per_cycle", float(processed), 1.0)
        logging.info(audit_event("cycle_complete", "system", "scheduler"))
        logging.info("Cycle complete processed=%s matches=%s excel=%s", processed, len(ranked), args.excel_output)

        if args.once:
            break
        time.sleep(max(1, args.interval_minutes) * 60)


if __name__ == "__main__":
    main()
