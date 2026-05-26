"""Resume tailoring agent — generates a tailored LaTeX resume using Ollama."""
from __future__ import annotations

import json
import logging
import re
from pathlib import Path

from backend.ai.ollama_client import get_ollama

logger = logging.getLogger("tailor")
PROFILE_PATH = Path(__file__).parent.parent / "data" / "profile.json"
TEMPLATE_PATH = Path(__file__).parent.parent / "data" / "resume_template.tex"


def _extract_keywords(job_description: str) -> list[str]:
    """Extract top technical keywords from job description."""
    common = {
        "python", "pytorch", "tensorflow", "langchain", "langgraph", "rag",
        "llm", "nlp", "mlops", "docker", "kubernetes", "fastapi", "gcp",
        "aws", "azure", "data scientist", "machine learning", "deep learning",
        "transformer", "bert", "llama", "vector database", "embeddings",
        "fine-tuning", "prompt engineering", "multi-agent", "computer vision",
        "data engineering", "kafka", "spark", "snowflake", "bigquery",
    }
    desc_lower = job_description.lower()
    found = [k for k in common if k in desc_lower]
    return found[:15]


def _fill_latex_template(profile: dict, tailored_summary: str, keywords: list[str]) -> str:
    template = TEMPLATE_PATH.read_text(encoding="utf-8")
    replacements = {
        "{{NAME}}": profile.get("name", "Your Name"),
        "{{EMAIL}}": profile.get("email", ""),
        "{{PHONE}}": profile.get("phone", ""),
        "{{LINKEDIN}}": profile.get("linkedin", ""),
        "{{GITHUB}}": profile.get("github", ""),
        "{{SUMMARY}}": tailored_summary.replace("&", r"\&").replace("#", r"\#"),
        "{{SKILLS}}": ", ".join(keywords[:20]) if keywords else ", ".join(profile.get("skills", [])[:20]),
    }
    for k, v in replacements.items():
        template = template.replace(k, v)
    return template


async def tailor_resume(job_title: str, company: str, job_description: str) -> dict:
    profile = json.loads(PROFILE_PATH.read_text())
    ollama = get_ollama()
    keywords = _extract_keywords(job_description)

    system_prompt = (
        "You are an expert ATS-optimized resume writer. "
        "Write a 2-3 sentence professional summary tailored to the job description. "
        "Be specific, quantified where possible, and weave in the top keywords naturally."
    )
    user_prompt = (
        f"Job: {job_title} at {company}\n"
        f"Description snippet: {job_description[:1000]}\n"
        f"Candidate background: {profile.get('summary', '')}\n"
        f"Key skills: {', '.join(profile.get('skills', [])[:20])}\n\n"
        "Write a tailored professional summary (2-3 sentences max):"
    )

    tailored_summary = await ollama.generate(user_prompt, system=system_prompt, max_tokens=150)
    if tailored_summary.startswith("[Ollama"):
        tailored_summary = profile.get("summary", "")

    latex = _fill_latex_template(profile, tailored_summary, keywords)

    # ATS gap analysis
    gap_prompt = (
        f"Compare these job requirements: {job_description[:500]}\n"
        f"Against candidate skills: {', '.join(profile.get('skills', []))}\n"
        "List 3-5 skill gaps as a JSON array of strings. Only list actual missing skills."
    )
    gap_response = await ollama.generate(gap_prompt, max_tokens=200)
    gaps: list[str] = []
    try:
        match = re.search(r"\[.*?\]", gap_response, re.DOTALL)
        if match:
            gaps = json.loads(match.group())
    except Exception:
        gaps = []

    return {
        "latex": latex,
        "tailored_summary": tailored_summary,
        "matched_keywords": keywords,
        "skill_gaps": gaps,
        "job_title": job_title,
        "company": company,
    }
