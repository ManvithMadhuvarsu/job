from __future__ import annotations

import httpx

from backend.connectors.base import BaseConnector, RawJob


class WorkdayConnector(BaseConnector):
    """Hits Workday's public job search JSON endpoint (no scraping, no auth)."""
    platform = "workday"

    async def fetch_jobs(self, company_slug: str, company_name: str) -> list[RawJob]:
        # company_slug format: "tenant_id|domain_number|job_board_id"
        # e.g. "microsoft|5|microsoftcareers"
        parts = company_slug.split("|")
        if len(parts) < 3:
            return []
        tenant, domain_num, board = parts[0], parts[1], parts[2]
        url = (
            f"https://{tenant}.wd{domain_num}.myworkdayjobs.com"
            f"/wday/cxs/{tenant}/{board}/jobs"
        )
        payload = {
            "appliedFacets": {},
            "limit": 50,
            "offset": 0,
            "searchText": "machine learning OR AI OR data scientist OR NLP OR MLOps",
        }
        async with httpx.AsyncClient(timeout=25.0) as client:
            try:
                r = await client.post(
                    url,
                    json=payload,
                    headers={
                        "Content-Type": "application/json",
                        "User-Agent": "JobSearchBot/1.0",
                    },
                )
                if r.status_code in (404, 403, 400):
                    return []
                r.raise_for_status()
                data = r.json()
            except Exception:
                return []

        jobs = []
        for item in data.get("jobPostings", []):
            title = item.get("title", "") or ""
            if not self._is_relevant_title(title):
                continue
            location = item.get("locationsText", "") or ""
            ext_path = item.get("externalPath", "") or ""
            apply_url = f"https://{tenant}.wd{domain_num}.myworkdayjobs.com{ext_path}" if ext_path else f"https://{tenant}.wd{domain_num}.myworkdayjobs.com/{board}"

            jobs.append(RawJob(
                external_id=f"wd_{tenant}_{item.get('bulletFields', [''])[0] if item.get('bulletFields') else ''}_{title[:20]}",
                title=title,
                company=company_name,
                company_slug=company_slug,
                location=location or "India",
                url=apply_url,
                ats_platform="workday",
                summary=item.get("jobDescription", "")[:300] if item.get("jobDescription") else "",
                raw=item,
            ))
        return jobs
