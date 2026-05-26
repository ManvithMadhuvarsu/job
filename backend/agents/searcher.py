"""Job search agent — fans out to all ATS connectors for every registered company."""
from __future__ import annotations

import asyncio
import logging
from datetime import datetime
from hashlib import sha256

from sqlalchemy import select, update

from backend.connectors.greenhouse import GreenhouseConnector
from backend.connectors.lever import LeverConnector
from backend.connectors.ashby import AshbyConnector
from backend.connectors.smartrecruiters import SmartRecruitersConnector
from backend.connectors.workday import WorkdayConnector
from backend.database import AsyncSessionLocal, CompanyModel, JobModel
from backend.ws.manager import get_ws_manager

logger = logging.getLogger("searcher")

CONNECTORS = {
    "greenhouse": GreenhouseConnector(),
    "lever": LeverConnector(),
    "ashby": AshbyConnector(),
    "smartrecruiters": SmartRecruitersConnector(),
    "workday": WorkdayConnector(),
}

MAX_CONCURRENT = 8


async def _fetch_company(company: CompanyModel) -> list[dict]:
    connector = CONNECTORS.get(company.ats_platform)
    if not connector:
        return []
    try:
        jobs = await connector.fetch_jobs(company.slug, company.name)
        return jobs
    except Exception as e:
        logger.warning(f"Failed to fetch {company.name}: {e}")
        return []


async def run_search() -> dict:
    ws = get_ws_manager()
    async with AsyncSessionLocal() as db:
        companies = list(await db.scalars(select(CompanyModel).where(CompanyModel.is_active == True)))

    logger.info(f"Searcher: scanning {len(companies)} companies")
    sem = asyncio.Semaphore(MAX_CONCURRENT)
    total_found = 0
    total_new = 0

    async def bounded_fetch(company: CompanyModel):
        nonlocal total_found, total_new
        async with sem:
            raw_jobs = await _fetch_company(company)
        if not raw_jobs:
            return

        total_found += len(raw_jobs)
        new_this_company = 0
        async with AsyncSessionLocal() as db:
            for job in raw_jobs:
                ext_id = job.external_id
                exists = await db.scalar(select(JobModel).where(JobModel.external_id == ext_id))
                if exists:
                    continue
                db.add(JobModel(
                    external_id=ext_id,
                    title=job.title,
                    company=job.company,
                    company_slug=job.company_slug,
                    location=job.location,
                    lat=company.lat,
                    lng=company.lng,
                    url=job.url,
                    salary=job.salary or None,
                    yoe_required=job.yoe_required or None,
                    summary=job.summary or None,
                    description=job.description or None,
                    ats_platform=job.ats_platform,
                    posted_at=job.posted_at,
                ))
                new_this_company += 1

            # Update company open_jobs count and last_scanned
            await db.execute(
                update(CompanyModel)
                .where(CompanyModel.id == company.id)
                .values(open_jobs=len(raw_jobs), last_scanned=datetime.utcnow())
            )
            await db.commit()

        total_new += new_this_company
        if new_this_company > 0:
            logger.info(f"  {company.name}: +{new_this_company} new jobs")
            # Broadcast new jobs to dashboard
            for job in raw_jobs[:new_this_company]:
                await ws.broadcast("job:new", {
                    "title": job.title,
                    "company": job.company,
                    "location": job.location,
                    "url": job.url,
                    "ats_platform": job.ats_platform,
                })

    await asyncio.gather(*[bounded_fetch(c) for c in companies])
    logger.info(f"Searcher: found={total_found} new={total_new}")

    await ws.broadcast("stats:update", {"total_found": total_found, "new_jobs": total_new})
    return {"found": total_found, "new": total_new}
