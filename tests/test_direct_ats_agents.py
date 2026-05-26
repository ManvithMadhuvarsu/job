from job_platform.agents import CompanyDiscoveryAgent
from job_platform.connectors import keep_job_for_profile, role_matches_target, seniority_matches_target
from job_platform.contracts import JobCanonical, SourcePolicy
from job_platform.policy import SourcePolicyEngine


def test_company_discovery_uses_direct_ats_sources_only():
    seeds = CompanyDiscoveryAgent().direct_ats_seeds()
    assert seeds
    assert all(seed.connector_type in {"greenhouse", "lever", "ashby", "smartrecruiters"} for seed in seeds)
    assert all("linkedin" not in seed.source_url.lower() for seed in seeds)


def test_policy_allows_direct_company_public_api():
    decision = SourcePolicyEngine().decide(
        SourcePolicy(
            source_id="company:test",
            acquisition_mode="greenhouse",
            legal_status="direct_company_public_api",
            allow_crawl=True,
        ),
        "https://boards-api.greenhouse.io/v1/boards/test/jobs",
    )
    assert decision.allowed


def test_target_role_and_location_filter_accepts_ai_remote_job():
    job = JobCanonical(
        source_id="company:test",
        source_name="Test",
        external_id="1",
        title="Machine Learning Intern",
        company="Test",
        location="India Remote",
        description_text="Build RAG systems with Python, PyTorch, embeddings, and FastAPI.",
        apply_url="https://example.com/apply",
    )
    assert role_matches_target(job.title, job.description_text)
    assert keep_job_for_profile(job)


def test_generic_internship_without_ai_signal_is_rejected():
    assert not role_matches_target("People Operations Intern", "Coordinate benefits and onboarding.")
    assert not role_matches_target("Legal Intern", "Review contracts and policies.")


def test_target_filter_rejects_unrelated_non_target_location_job():
    job = JobCanonical(
        source_id="company:test",
        source_name="Test",
        external_id="2",
        title="Payroll Specialist",
        company="Test",
        location="Paris, France",
        description_text="Payroll operations and benefits administration.",
        apply_url="https://example.com/apply",
    )
    assert not keep_job_for_profile(job)


def test_target_filter_rejects_high_seniority_roles():
    assert not seniority_matches_target(
        "Senior Staff Machine Learning Engineer",
        "",
        "Build LLM systems with Python.",
    )
    assert not seniority_matches_target(
        "Machine Learning Engineer",
        "3+ years experience",
        "Production ML systems.",
    )
    assert seniority_matches_target(
        "Junior Machine Learning Engineer",
        "0-1 years experience",
        "Python and ML projects.",
    )
