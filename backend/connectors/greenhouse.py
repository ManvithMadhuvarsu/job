from __future__ import annotations

from datetime import datetime

import httpx

from backend.connectors.base import BaseConnector, RawJob


class GreenhouseConnector(BaseConnector):
    platform = "greenhouse"
    BASE = "https://boards-api.greenhouse.io/v1/boards"

    async def fetch_jobs(self, company_slug: str, company_name: str) -> list[RawJob]:
        url = f"{self.BASE}/{company_slug}/jobs?content=true"
        async with httpx.AsyncClient(timeout=20.0) as client:
            try:
                r = await client.get(url, headers={"User-Agent": "JobSearchBot/1.0"})
                if r.status_code == 404:
                    return []
                r.raise_for_status()
                data = r.json()
            except Exception:
                return []

        jobs = []
        for item in data.get("jobs", []):
            location = item.get("location", {}).get("name", "") or ""
            title = item.get("title", "") or ""
            if not self._is_relevant_location(location) and not self._is_relevant_title(title):
                continue
            if not self._is_relevant_title(title):
                continue

            posted_raw = item.get("updated_at", "") or ""
            posted_at = None
            try:
                posted_at = datetime.fromisoformat(posted_raw.replace("Z", "+00:00"))
            except Exception:
                pass

            content = item.get("content", "") or ""
            summary = content[:500].replace("<p>", "").replace("</p>", " ").replace("<br>", " ")[:300]

            jobs.append(RawJob(
                external_id=f"gh_{company_slug}_{item.get('id', '')}",
                title=title,
                company=company_name,
                company_slug=company_slug,
                location=location or "India",
                url=item.get("absolute_url", f"https://boards.greenhouse.io/{company_slug}"),
                ats_platform="greenhouse",
                summary=summary,
                description=content[:2000],
                posted_at=posted_at,
                raw=item,
            ))
        return jobs
