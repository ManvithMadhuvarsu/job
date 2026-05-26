from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import PlainTextResponse

from backend.agents.tailor import tailor_resume

router = APIRouter(prefix="/api/resume", tags=["resume"])
PROFILE_PATH = Path(__file__).parent.parent / "data" / "profile.json"


@router.get("/profile")
async def get_profile():
    return json.loads(PROFILE_PATH.read_text())


@router.post("/profile")
async def update_profile(body: dict):
    PROFILE_PATH.write_text(json.dumps(body, indent=2))
    return {"saved": True}


@router.post("/tailor")
async def tailor(body: dict):
    job_title = body.get("job_title", "")
    company = body.get("company", "")
    description = body.get("description", "")
    if not job_title:
        return {"error": "job_title required"}
    result = await tailor_resume(job_title, company, description)
    return result


@router.get("/template", response_class=PlainTextResponse)
async def get_template():
    path = Path(__file__).parent.parent / "data" / "resume_template.tex"
    return path.read_text(encoding="utf-8")
