from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import CompanyModel, get_db

router = APIRouter(prefix="/api/companies", tags=["companies"])


@router.get("")
async def list_companies(db: AsyncSession = Depends(get_db)):
    companies = list(await db.scalars(select(CompanyModel).order_by(CompanyModel.open_jobs.desc())))
    return {"companies": [c.to_dict() for c in companies]}


@router.get("/map")
async def map_data(db: AsyncSession = Depends(get_db)):
    """Returns minimal data for the geo map — lat, lng, name, open_jobs."""
    companies = list(await db.scalars(select(CompanyModel)))
    return {
        "points": [
            {
                "slug": c.slug,
                "name": c.name,
                "city": c.city,
                "lat": c.lat,
                "lng": c.lng,
                "open_jobs": c.open_jobs,
                "ats_platform": c.ats_platform,
            }
            for c in companies
        ]
    }


@router.get("/stats")
async def company_stats(db: AsyncSession = Depends(get_db)):
    total = await db.scalar(select(func.count(CompanyModel.id)))
    active = await db.scalar(select(func.count(CompanyModel.id)).where(CompanyModel.open_jobs > 0))
    by_city = list(await db.execute(
        select(CompanyModel.city, func.count(CompanyModel.id))
        .group_by(CompanyModel.city)
        .order_by(func.count(CompanyModel.id).desc())
    ))
    by_ats = list(await db.execute(
        select(CompanyModel.ats_platform, func.count(CompanyModel.id))
        .group_by(CompanyModel.ats_platform)
        .order_by(func.count(CompanyModel.id).desc())
    ))
    return {
        "total": total or 0,
        "with_openings": active or 0,
        "by_city": [{"city": r[0], "count": r[1]} for r in by_city],
        "by_ats": [{"platform": r[0], "count": r[1]} for r in by_ats],
    }
