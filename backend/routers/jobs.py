from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import JobModel, get_db

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


@router.get("")
async def list_jobs(
    db: AsyncSession = Depends(get_db),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: str | None = None,
    min_score: float = Query(0.0),
    location: str | None = None,
    company: str | None = None,
    search: str | None = None,
    sort: str = Query("match_score"),  # match_score | discovered_at | posted_at
):
    q = select(JobModel)
    if status:
        q = q.where(JobModel.status == status)
    if min_score > 0:
        q = q.where(JobModel.match_score >= min_score)
    if location:
        q = q.where(JobModel.location.ilike(f"%{location}%"))
    if company:
        q = q.where(JobModel.company.ilike(f"%{company}%"))
    if search:
        q = q.where(
            JobModel.title.ilike(f"%{search}%") |
            JobModel.company.ilike(f"%{search}%") |
            JobModel.summary.ilike(f"%{search}%")
        )

    if sort == "discovered_at":
        q = q.order_by(desc(JobModel.discovered_at))
    elif sort == "posted_at":
        q = q.order_by(desc(JobModel.posted_at))
    else:
        q = q.order_by(desc(JobModel.match_score), desc(JobModel.discovered_at))

    total = await db.scalar(select(func.count()).select_from(q.subquery()))
    q = q.offset((page - 1) * page_size).limit(page_size)
    jobs = list(await db.scalars(q))
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "jobs": [j.to_dict() for j in jobs],
    }


@router.get("/stats")
async def job_stats(db: AsyncSession = Depends(get_db)):
    total = await db.scalar(select(func.count(JobModel.id)))
    new_count = await db.scalar(select(func.count(JobModel.id)).where(JobModel.status == "new"))
    applied = await db.scalar(select(func.count(JobModel.id)).where(JobModel.status == "applied"))
    saved = await db.scalar(select(func.count(JobModel.id)).where(JobModel.status == "saved"))
    high_match = await db.scalar(select(func.count(JobModel.id)).where(JobModel.match_score >= 0.7))
    return {
        "total": total or 0,
        "new": new_count or 0,
        "applied": applied or 0,
        "saved": saved or 0,
        "high_match": high_match or 0,
    }


@router.patch("/{job_id}/status")
async def update_status(job_id: int, body: dict, db: AsyncSession = Depends(get_db)):
    job = await db.get(JobModel, job_id)
    if not job:
        return {"error": "Not found"}
    allowed = {"new", "saved", "applied", "rejected"}
    new_status = body.get("status", "")
    if new_status not in allowed:
        return {"error": f"Invalid status. Allowed: {allowed}"}
    job.status = new_status
    await db.commit()
    return {"id": job_id, "status": new_status}
