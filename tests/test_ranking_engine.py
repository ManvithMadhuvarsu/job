from job_platform.contracts import CandidateProfile, JobCanonical
from job_platform.ranking import RankingEngine


def test_ranking_scores_jobs():
    profile = CandidateProfile(
        candidate_id="c1",
        technical_skills=["Python", "NLP"],
        keywords=["Machine Learning Engineer"],
        preferred_locations=["Hyderabad"],
        total_years_experience=2,
    )
    job = JobCanonical(
        source_id="s1",
        source_name="src",
        external_id="1",
        title="Machine Learning Engineer",
        company="Acme",
        location="Hyderabad",
        experience_text="1-3 years",
        description_text="Python NLP experience required",
        apply_url="https://example.com/job/1",
        dedupe_key="k1",
        quality_confidence=0.9,
    )
    result = RankingEngine().score(profile, [job])[0]
    assert result.final_score > 50
    assert result.rejected is False
