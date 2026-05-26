from job_platform.contracts import JobCanonical
from job_platform.dedupe import dedupe_jobs
from job_platform.normalizer import normalize_jobs


def test_dedupe_jobs_merges_duplicates():
    j1 = JobCanonical(
        source_id="s1",
        source_name="src",
        external_id="1",
        title="ML Engineer",
        company="Acme",
        location="hyderabad",
        apply_url="https://example.com/job/1",
    )
    j2 = JobCanonical(
        source_id="s1",
        source_name="src",
        external_id="2",
        title="ML Engineer",
        company="Acme",
        location="Hyderabad",
        apply_url="https://example.com/job/1?ref=x",
    )
    deduped = dedupe_jobs([j1, j2])
    assert len(deduped) == 1


def test_normalizer_location_alias():
    job = JobCanonical(
        source_id="s1",
        source_name="src",
        external_id="1",
        title="  Data Engineer ",
        company=" Acme ",
        location="bengaluru",
        apply_url="https://example.com/2",
    )
    normalized = normalize_jobs([job])[0]
    assert normalized.location == "Bangalore"
    assert normalized.title == "Data Engineer"
