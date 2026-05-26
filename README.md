# JobRadar AI — Multi-Agent Job Search System

A real-time, production-grade multi-agent system that continuously searches **direct company career pages** (via Greenhouse, Lever, Ashby, SmartRecruiters, Workday APIs) — not job aggregators — and presents matched jobs on a live dashboard with an interactive geo map.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│              ORCHESTRATOR (APScheduler)              │
│   Runs agents on separate threads / event loops      │
└──────┬──────────────┬───────────────┬───────────────┘
       │              │               │
       ▼              ▼               ▼
 COMPANY          JOB SEARCH      JOB MATCHER
 DISCOVERY        AGENT           AGENT
 (seeds 217+      (Greenhouse,    (Ollama embeddings
  companies)       Lever, Ashby,   + keyword scoring)
                   SmartRec, WD)
                                       │
                               RESUME TAILOR
                               (Llama 3.2 → LaTeX)
                                       │
                          FastAPI + WebSocket (port 8001)
                                       │
                          React Dashboard (port 5173)
```

## Quick Start

### 1. Backend
```bash
cd D:\Projects\job
pip install -r requirements.txt
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8001 --reload
```

### 2. Frontend (new terminal)
```bash
cd D:\Projects\job\frontend
npm install
npm run dev
```

Open **http://localhost:5173**

### 3. Ollama (optional — enables semantic matching)
```bash
ollama pull llama3.2:3b
ollama pull nomic-embed-text
```

---

## What the agents do

| Agent | Schedule | What |
|-------|----------|------|
| Company Discovery | Every 6h | Seeds 217+ companies from `backend/data/companies.json` |
| Job Searcher | Every 30min | Hits ATS APIs for all companies, stores new jobs |
| Job Matcher | Every 35min | Scores jobs 0–100% vs. your profile (Ollama + keywords) |
| Resume Tailor | On demand | Generates tailored LaTeX resume via Llama 3.2 |

## Target Locations
Hyderabad · Bengaluru · Chennai · Visakhapatnam · Amaravati · India Remote · Anywhere Remote

## ATS Platforms Covered
- **Greenhouse** — 147 companies (HighRadius, Darwinbox, Databricks, Snowflake, NVIDIA, PayPal, Sprinklr, Zenoti…)
- **Lever** — 42 companies (Freshworks, Postman, Chargebee, Flipkart, PhonePe, MoEngage…)
- **Ashby** — 14 companies (Sarvam AI, Krutrim, Zepto, Ola Electric, Ninjacart…)
- **SmartRecruiters** — 6 companies (TCS, Wipro, HCL, Infosys, Cognizant, Tech Mahindra)
- **Workday** — 8 companies (Microsoft, Amazon, Google, Accenture, IBM…)

## Dashboard Pages

| Page | Features |
|------|----------|
| **Dashboard** | Job cards with match %, filter by status/score/location, one-click apply |
| **Company Map** | Interactive Leaflet map, circle size = openings count, ATS color legend |
| **Agents** | Real-time agent status, trigger manually, Ollama health monitor |
| **Resume AI** | Edit candidate profile, tailor LaTeX resume for any job via Llama |

## Candidate Profile
Edit `backend/data/profile.json` or use the **Resume AI** page. This drives all matching and LaTeX generation.

## Configuration
Copy `.env.example` to `.env`:
```
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_GENERATION_MODEL=llama3.2:3b
OLLAMA_EMBEDDING_MODEL=nomic-embed-text:latest
SEARCH_INTERVAL_MINUTES=30
```

## Add More Companies
Add entries to `backend/data/companies.json`:
```json
{
  "slug": "company-greenhouse-slug",
  "name": "Company Name",
  "ats": "greenhouse",
  "city": "Hyderabad",
  "lat": 17.385,
  "lng": 78.4867,
  "career_url": "https://boards.greenhouse.io/slug"
}
```
Trigger Company Discovery from the Agents page to pick it up immediately.
