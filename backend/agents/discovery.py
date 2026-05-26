"""Company discovery — seeds from companies.json + Overpass API for dynamic tech company discovery."""
from __future__ import annotations

import asyncio
import json
import logging
from pathlib import Path

import httpx
from sqlalchemy import select

from backend.database import AsyncSessionLocal, CompanyModel

logger = logging.getLogger("discovery")
COMPANIES_JSON = Path(__file__).parent.parent / "data" / "companies.json"

# Overpass API — finds offices/headquarters of tech companies in target cities
OVERPASS_URL = "https://overpass-api.de/api/interpreter"

# Target cities with bounding boxes (south, west, north, east)
TARGET_CITIES: dict[str, tuple[float, float, float, float]] = {
    "Hyderabad": (17.2, 78.3, 17.6, 78.7),
    "Bengaluru": (12.7, 77.4, 13.2, 77.8),
    "Chennai": (12.8, 80.1, 13.2, 80.4),
    "Visakhapatnam": (17.5, 83.1, 17.9, 83.5),
    "Amaravati": (16.4, 80.3, 16.7, 80.6),
}

# Overpass query for tech company offices
OVERPASS_QUERY_TEMPLATE = """
[out:json][timeout:30];
(
  node["office"="it"]["name"](BBOX);
  node["office"="company"]["name"](BBOX);
  node["amenity"="office"]["name"](BBOX);
  way["office"="it"]["name"](BBOX);
  way["office"="company"]["name"](BBOX);
);
out center;
"""

# Known ATS slug patterns for auto-detection
_ATS_PATTERNS = {
    "greenhouse": ["greenhouse", "lever", "ashby"],  # placeholders
}

# Greenhouse public company directory
GREENHOUSE_BOARD_API = "https://boards-api.greenhouse.io/v1/boards"
LEVER_POSTING_API = "https://api.lever.co/v0/postings"
ASHBY_BOARD_API = "https://api.ashbyhq.com/posting-api/job-board"

# Additional companies to probe (tech companies known to use ATS systems)
ADDITIONAL_GREENHOUSE_SLUGS = [
    # Global AI/ML companies
    ("openai", "OpenAI", "Remote", 37.3382, -121.8863),
    ("anthropic", "Anthropic", "Remote", 37.4419, -122.1430),
    ("cohere", "Cohere", "Remote", 43.6532, -79.3832),
    ("mistral", "Mistral AI", "Remote", 48.8566, 2.3522),
    ("stability", "Stability AI", "Remote", 51.5074, -0.1278),
    ("huggingface", "Hugging Face", "Remote", 40.7128, -74.0060),
    ("scale", "Scale AI", "Remote", 37.7749, -122.4194),
    ("together", "Together AI", "Remote", 37.3861, -122.0839),
    ("anyscale", "Anyscale", "Remote", 37.8044, -122.2712),
    ("weights-biases", "Weights & Biases", "Remote", 37.7749, -122.4194),
    ("comet-ml", "Comet ML", "Remote", 40.7128, -74.0060),
    ("dataiku", "Dataiku", "Remote", 48.8566, 2.3522),
    ("h2oai", "H2O.ai", "Remote", 37.7749, -122.4194),
    ("verta", "Verta AI", "Remote", 37.3861, -122.0839),
    ("labelbox", "Labelbox", "Remote", 37.7749, -122.4194),
    ("aquant", "Aquant", "Remote", 40.7128, -74.0060),
    ("clarifai", "Clarifai", "Remote", 40.7128, -74.0060),
    ("deepmind", "Google DeepMind", "Bengaluru", 12.9716, 77.5946),
    ("google-deepmind", "DeepMind", "Remote", 51.5074, -0.1278),
    ("inflection", "Inflection AI", "Remote", 37.3861, -122.0839),
    ("adept", "Adept AI", "Remote", 37.7749, -122.4194),
    ("character", "Character.ai", "Remote", 37.3382, -121.8863),
    ("runway", "Runway ML", "Remote", 40.7128, -74.0060),
    ("pika", "Pika Labs", "Remote", 37.3861, -122.0839),
    # Indian AI companies (Greenhouse)
    ("sarvam", "Sarvam AI", "Bengaluru", 12.9716, 77.5946),
    ("truefoundry", "TrueFoundry", "Bengaluru", 12.9716, 77.5946),
    ("portkey", "Portkey AI", "Remote", 12.9716, 77.5946),
    ("superagi", "SuperAGI", "Bengaluru", 12.9716, 77.5946),
    ("sprinklr", "Sprinklr", "Hyderabad", 17.3850, 78.4867),
    ("highradius", "HighRadius", "Hyderabad", 17.3850, 78.4867),
    ("darwinbox", "Darwinbox", "Hyderabad", 17.3850, 78.4867),
    ("mindex", "mIndex", "Hyderabad", 17.3850, 78.4867),
    # More global ML companies
    ("cerebras", "Cerebras Systems", "Remote", 37.3861, -122.0839),
    ("groq", "Groq", "Remote", 37.3861, -122.0839),
    ("sambanova", "SambaNova Systems", "Remote", 37.3861, -122.0839),
    ("graphcore", "Graphcore", "Remote", 51.4545, -2.5879),
    ("preferred-networks", "Preferred Networks", "Remote", 35.6762, 139.6503),
    ("cleanlab", "Cleanlab", "Remote", 42.3601, -71.0589),
    ("arize", "Arize AI", "Remote", 37.8044, -122.2712),
    ("evidently", "Evidently AI", "Remote", 37.7749, -122.4194),
    ("wandb", "Weights & Biases", "Remote", 37.7749, -122.4194),
    ("neptune-ai", "Neptune.ai", "Remote", 52.2297, 21.0122),
    ("zenml", "ZenML", "Remote", 48.1351, 11.5820),
    ("bentoml", "BentoML", "Remote", 37.7749, -122.4194),
    ("modal", "Modal", "Remote", 40.7128, -74.0060),
    ("replicate", "Replicate", "Remote", 37.7749, -122.4194),
    ("banana", "Banana.dev", "Remote", 37.7749, -122.4194),
    # Big tech India offices
    ("microsoft", "Microsoft India", "Hyderabad", 17.4435, 78.3772),
    ("google", "Google India", "Hyderabad", 17.4126, 78.4601),
    ("amazon", "Amazon India", "Hyderabad", 17.4399, 78.3489),
    ("meta", "Meta India", "Hyderabad", 17.3850, 78.4867),
    ("adobe", "Adobe India", "Hyderabad", 17.4418, 78.3845),
    ("oracle", "Oracle India", "Hyderabad", 17.4120, 78.4672),
    ("sap", "SAP Labs India", "Hyderabad", 17.4324, 78.3745),
    ("cisco", "Cisco India", "Hyderabad", 17.4279, 78.3521),
    ("qualcomm", "Qualcomm India", "Hyderabad", 17.4279, 78.3521),
    ("nvidia", "NVIDIA India", "Hyderabad", 17.4435, 78.3772),
    ("intuit", "Intuit India", "Hyderabad", 17.4435, 78.3772),
    ("servicenow", "ServiceNow India", "Hyderabad", 17.4435, 78.3772),
    ("salesforce", "Salesforce India", "Hyderabad", 17.4435, 78.3772),
    ("databricks", "Databricks India", "Bengaluru", 12.9716, 77.5946),
    ("snowflake", "Snowflake India", "Bengaluru", 12.9716, 77.5946),
    ("confluent", "Confluent India", "Bengaluru", 12.9716, 77.5946),
    ("elastic", "Elastic India", "Bengaluru", 12.9716, 77.5946),
    ("hashicorp", "HashiCorp India", "Bengaluru", 12.9716, 77.5946),
    ("gitlab", "GitLab India", "Bengaluru", 12.9716, 77.5946),
    ("mongodb", "MongoDB India", "Bengaluru", 12.9716, 77.5946),
    ("cockroachdb", "CockroachDB India", "Bengaluru", 12.9716, 77.5946),
    ("clickhouse", "ClickHouse India", "Bengaluru", 12.9716, 77.5946),
    ("pinecone", "Pinecone", "Remote", 37.7749, -122.4194),
    ("weaviate", "Weaviate", "Remote", 52.3676, 4.9041),
    ("qdrant", "Qdrant", "Remote", 52.5200, 13.4050),
    ("chroma", "Chroma", "Remote", 37.7749, -122.4194),
    ("milvus", "Zilliz / Milvus", "Remote", 37.7749, -122.4194),
    ("langchain", "LangChain", "Remote", 37.7749, -122.4194),
    ("llamaindex", "LlamaIndex", "Remote", 37.7749, -122.4194),
    ("guardrailsai", "Guardrails AI", "Remote", 37.7749, -122.4194),
    ("pydantic", "Pydantic", "Remote", 51.5074, -0.1278),
    ("fastapi", "FastAPI / Tiangolo", "Remote", 40.7128, -74.0060),
]

ADDITIONAL_LEVER_SLUGS = [
    ("freshworks", "Freshworks", "Chennai", 13.0827, 80.2707),
    ("postman", "Postman", "Bengaluru", 12.9716, 77.5946),
    ("chargebee", "Chargebee", "Chennai", 13.0827, 80.2707),
    ("flipkart", "Flipkart", "Bengaluru", 12.9716, 77.5946),
    ("phonepe", "PhonePe", "Bengaluru", 12.9716, 77.5946),
    ("moengage", "MoEngage", "Bengaluru", 12.9716, 77.5946),
    ("browserstack", "BrowserStack", "Hyderabad", 17.3850, 78.4867),
    ("hasura", "Hasura", "Bengaluru", 12.9716, 77.5946),
    ("razorpay", "Razorpay", "Bengaluru", 12.9716, 77.5946),
    ("meesho", "Meesho", "Bengaluru", 12.9716, 77.5946),
    ("unacademy", "Unacademy", "Bengaluru", 12.9716, 77.5946),
    ("groww", "Groww", "Bengaluru", 12.9716, 77.5946),
    ("cred", "CRED", "Bengaluru", 12.9716, 77.5946),
    ("slice", "Slice", "Bengaluru", 12.9716, 77.5946),
    ("ninjacart", "Ninjacart", "Bengaluru", 12.9716, 77.5946),
    ("dunzo", "Dunzo", "Bengaluru", 12.9716, 77.5946),
    ("licious", "Licious", "Bengaluru", 12.9716, 77.5946),
    ("dehaat", "DeHaat", "Bengaluru", 12.9716, 77.5946),
    ("agnikul", "Agnikul Cosmos", "Chennai", 13.0827, 80.2707),
    ("skyroot", "Skyroot Aerospace", "Hyderabad", 17.3850, 78.4867),
    ("pixxel", "Pixxel", "Bengaluru", 12.9716, 77.5946),
    ("ather", "Ather Energy", "Bengaluru", 12.9716, 77.5946),
    ("rapido", "Rapido", "Bengaluru", 12.9716, 77.5946),
    ("udaan", "Udaan", "Bengaluru", 12.9716, 77.5946),
    ("moglix", "Moglix", "Hyderabad", 17.3850, 78.4867),
    ("ofbusiness", "OfBusiness", "Bengaluru", 12.9716, 77.5946),
    ("elasticrun", "ElasticRun", "Pune", 18.5204, 73.8567),
    ("shiprocket", "Shiprocket", "Bengaluru", 12.9716, 77.5946),
    ("delhivery", "Delhivery", "Bengaluru", 12.9716, 77.5946),
    ("ecom-express", "Ecom Express", "Hyderabad", 17.3850, 78.4867),
    ("innovaccer", "Innovaccer", "Noida", 28.5355, 77.3910),
    ("healthifyme", "HealthifyMe", "Bengaluru", 12.9716, 77.5946),
    ("pristyncare", "Pristyn Care", "Bengaluru", 12.9716, 77.5946),
    ("mfine", "mfine", "Bengaluru", 12.9716, 77.5946),
    ("niramai", "NIRAMAI", "Bengaluru", 12.9716, 77.5946),
    ("vyom", "Vyom Labs", "Pune", 18.5204, 73.8567),
    ("talentai", "Talent.ai", "Remote", 12.9716, 77.5946),
    ("eightfold", "Eightfold AI", "Bengaluru", 12.9716, 77.5946),
    ("turing", "Turing", "Remote", 37.3861, -122.0839),
    ("toptal", "Toptal", "Remote", 40.7128, -74.0060),
    ("deel", "Deel", "Remote", 37.7749, -122.4194),
    ("remote", "Remote.com", "Remote", 37.7749, -122.4194),
]

ADDITIONAL_ASHBY_SLUGS = [
    ("krutrim", "Krutrim", "Bengaluru", 12.9716, 77.5946),
    ("zepto", "Zepto", "Mumbai", 19.0760, 72.8777),
    ("ola-electric", "Ola Electric", "Bengaluru", 12.9716, 77.5946),
    ("yulu", "Yulu", "Bengaluru", 12.9716, 77.5946),
    ("bounce", "Bounce", "Bengaluru", 12.9716, 77.5946),
    ("logicai", "Logic AI", "Hyderabad", 17.3850, 78.4867),
    ("sarvam-ai", "Sarvam AI", "Bengaluru", 12.9716, 77.5946),
    ("think-ai", "Think AI", "Remote", 17.3850, 78.4867),
    ("ai4bharat", "AI4Bharat", "Chennai", 13.0827, 80.2707),
    ("opennyai", "OpenNyAI", "Bengaluru", 12.9716, 77.5946),
    ("wadhwani-ai", "Wadhwani AI", "Mumbai", 19.0760, 72.8777),
    ("intain", "Intain", "Hyderabad", 17.3850, 78.4867),
    ("artpark", "ARTPARK", "Bengaluru", 12.9716, 77.5946),
    ("nference", "nference", "Bengaluru", 12.9716, 77.5946),
    ("cosmocloud", "Cosmocloud", "Hyderabad", 17.3850, 78.4867),
]


async def _overpass_discover(city: str, bbox: tuple[float, float, float, float]) -> list[dict]:
    """Query Overpass API for tech company offices in a city bounding box."""
    s, w, n, e = bbox
    bbox_str = f"{s},{w},{n},{e}"
    query = OVERPASS_QUERY_TEMPLATE.replace("BBOX", bbox_str).strip()
    try:
        async with httpx.AsyncClient(timeout=35) as client:
            resp = await client.post(OVERPASS_URL, data={"data": query})
            if resp.status_code != 200:
                return []
            data = resp.json()
            results = []
            for elem in data.get("elements", []):
                tags = elem.get("tags", {})
                name = tags.get("name")
                if not name:
                    continue
                lat = elem.get("lat") or elem.get("center", {}).get("lat")
                lon = elem.get("lon") or elem.get("center", {}).get("lon")
                if not lat or not lon:
                    continue
                # Generate a slug from the name
                slug = name.lower().replace(" ", "-").replace(".", "").replace(",", "")[:50]
                results.append({
                    "slug": f"overpass_{slug}_{city.lower()[:3]}",
                    "name": name,
                    "city": city,
                    "lat": lat,
                    "lng": lon,
                    "ats": "greenhouse",  # Default — will be overridden by ATS detection
                    "source": "overpass",
                })
            logger.info(f"Overpass {city}: {len(results)} offices found")
            return results
    except Exception as e:
        logger.warning(f"Overpass query failed for {city}: {e}")
        return []


async def _probe_greenhouse(slug: str) -> bool:
    """Check if a slug is a valid Greenhouse board."""
    url = f"https://boards-api.greenhouse.io/v1/boards/{slug}/departments"
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            r = await client.get(url)
            return r.status_code == 200
    except Exception:
        return False


def _build_extra_companies() -> list[dict]:
    """Build the extra company entries from known slugs."""
    extras = []
    for slug, name, city, lat, lng in ADDITIONAL_GREENHOUSE_SLUGS:
        extras.append({
            "slug": slug, "name": name, "ats": "greenhouse",
            "city": city, "lat": lat, "lng": lng,
            "career_url": f"https://boards.greenhouse.io/{slug}",
        })
    for slug, name, city, lat, lng in ADDITIONAL_LEVER_SLUGS:
        extras.append({
            "slug": slug, "name": name, "ats": "lever",
            "city": city, "lat": lat, "lng": lng,
            "career_url": f"https://jobs.lever.co/{slug}",
        })
    for slug, name, city, lat, lng in ADDITIONAL_ASHBY_SLUGS:
        extras.append({
            "slug": slug, "name": name, "ats": "ashby",
            "city": city, "lat": lat, "lng": lng,
            "career_url": f"https://jobs.ashbyhq.com/{slug}",
        })
    return extras


async def run_discovery() -> dict:
    """Seed companies from JSON + dynamically discover via Overpass API."""
    # 1. Load static companies.json
    data = json.loads(COMPANIES_JSON.read_text(encoding="utf-8"))
    companies = data.get("companies", [])

    # 2. Add extra hardcoded companies
    extra = _build_extra_companies()
    companies = companies + extra

    # 3. Overpass discovery (runs in parallel for all cities)
    overpass_tasks = [
        _overpass_discover(city, bbox)
        for city, bbox in TARGET_CITIES.items()
    ]
    overpass_results = await asyncio.gather(*overpass_tasks, return_exceptions=True)
    for r in overpass_results:
        if isinstance(r, list):
            companies.extend(r)

    # 4. Deduplicate by slug
    seen_slugs: set[str] = set()
    unique: list[dict] = []
    for c in companies:
        slug = c.get("slug", "")
        if not slug or slug in seen_slugs:
            continue
        seen_slugs.add(slug)
        unique.append(c)

    # 5. Insert new companies into DB
    inserted = 0
    async with AsyncSessionLocal() as db:
        for c in unique:
            slug = c.get("slug", "")
            existing = await db.scalar(
                select(CompanyModel).where(CompanyModel.slug == slug)
            )
            if existing:
                continue
            db.add(CompanyModel(
                slug=slug,
                name=c.get("name", slug),
                ats_platform=c.get("ats", "greenhouse"),
                city=c.get("city", "India"),
                lat=float(c.get("lat", 17.3850)),
                lng=float(c.get("lng", 78.4867)),
                career_url=c.get("career_url"),
                open_jobs=0,
            ))
            inserted += 1
        await db.commit()

    logger.info(f"Discovery: seeded {inserted} new companies ({len(unique)} total)")
    return {"inserted": inserted, "total": len(unique)}
