from __future__ import annotations

from datetime import datetime

import httpx

from backend.connectors.base import BaseConnector, RawJob


class SmartRecruitersConnector(BaseConnector):
    platform = "smartrecruiters"
    BASE = "https://api.smartrecruiters.com/v1/companies"

    async def fetch_jobs(self, company_slug: str, company_name: str) -> list[RawJob]:
        url = f"{self.BASE}/{company_slug}/postings?status=ACTIVE&limit=100"
        async with httpx.AsyncClient(timeout=20.0) as client:
            try:
                r = await client.get(url, headers={"User-Agent": "JobSearchBot/1.0"})
                if r.status_code in (404, 403):
                    return []
                r.raise_for_status()
                data = r.json()
            except Exception:
                return []

        jobs = []
        for item in data.get("content", []):
            title = item.get("name", "") or ""
            if not self._is_relevant_title(title):
                continue

            loc_obj = item.get("location", {}) or {}
            city = loc_obj.get("city", "") or ""
            country = loc_obj.get("country", "") or ""
            location = f"{city}, {country}".strip(", ")

            posted_raw = item.get("releasedDate", "") or ""
            posted_at = None
            try:
                posted_at = datetime.fromisoformat(posted_raw.replace("Z", "+00:00"))
            except Exception:
                pass

            ref = item.get("ref", "") or ""
            apply_url = f"https://careers.smartrecruiters.com/{company_slug}/{ref}" if ref else f"https://careers.smartrecruiters.com/{company_slug}"

            jobs.append(RawJob(
                external_id=f"sr_{company_slug}_{item.get('id', '')}",
                title=title,
                company=company_name,
                company_slug=company_slug,
                location=location or "India",
                url=apply_url,
                ats_platform="smartrecruiters",
                summary=item.get("jobAd", {}).get("sections", {}).get("jobDescription", {}).get("text", "")[:300],
                posted_at=posted_at,
                raw=item,
            ))
        return jobs
