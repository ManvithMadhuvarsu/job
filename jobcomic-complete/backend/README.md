# JobComic Backend

Node.js + Express backend that powers resume parsing, ATS scoring, and multi-portal job aggregation.

## Architecture

```
src/
├── index.ts              → Entry point, starts server + cron jobs
├── app.ts                → Express setup, middleware, routes
├── routes/
│   ├── resume.ts         → POST /resume/parse, /resume/ats-score
│   └── jobs.ts           → POST /jobs/search, /jobs/match-score, /jobs/resume-match
├── services/
│   ├── resumeExtractor   → PDF/DOCX → plain text
│   ├── aiParser          → GPT-4o-mini: parse resume + ATS score + match score
│   ├── jobAggregator     → Parallel search: Google Jobs, LinkedIn, USAJobs, RemoteOK, WWR, Wellfound, Company Pages
│   └── cronService       → Hourly job alerts + daily 9AM summaries via Expo Push API
├── middleware/
│   └── auth.ts           → Firebase token verification
└── utils/
    ├── logger.ts          → Winston structured logging
    └── firebaseAdmin.ts   → Admin SDK for Firestore writes
```

## API Endpoints

### POST /api/resume/parse
Downloads resume from Firebase Storage URL, extracts text, parses with GPT-4, writes result to Firestore.

**Request:**
```json
{
  "fileUrl": "https://firebasestorage.googleapis.com/...",
  "resumeId": "firestore-doc-id",
  "userId": "firebase-uid"
}
```

**Response:**
```json
{
  "parsedData": { "name": "...", "skills": [...], ... },
  "atsScore": { "overall": 74, "breakdown": {...}, ... }
}
```

### POST /api/resume/ats-score
Recalculate ATS score from already-parsed data.

### POST /api/jobs/search
Search jobs across all portals.

**Request:**
```json
{
  "keywords": ["React", "TypeScript"],
  "location": "San Francisco, CA",
  "datePosted": "24h",
  "workType": ["remote", "hybrid"],
  "sector": ["private", "startup"]
}
```

### POST /api/jobs/resume-match
Fetch jobs matched to a specific resume (used by background fetch cron).

### POST /api/jobs/match-score
Score a single job against resume keywords.

## Job Portals

| Portal | Method | API Key Required |
|---|---|---|
| Google Jobs | SerpAPI | ✅ SERPAPI_KEY |
| LinkedIn Jobs | SerpAPI (Google site:) | ✅ SERPAPI_KEY |
| USAJobs (Gov) | Official free API | ✅ USAJOBS_API_KEY |
| RemoteOK | Free public API | ❌ |
| We Work Remotely | RSS feed | ❌ |
| Wellfound | SerpAPI (Google site:) | ✅ SERPAPI_KEY |
| Company Career Pages | SerpAPI (Google) | ✅ SERPAPI_KEY |

## Setup

```bash
git clone <repo>
cd jobcomic-backend
npm install

cp .env.example .env
# Fill in: OPENAI_API_KEY, SERPAPI_KEY, USAJOBS_API_KEY, Firebase credentials
```

### Get API Keys

1. **OpenAI** — https://platform.openai.com/api-keys
   - Used for: resume parsing, ATS scoring
   - Model: `gpt-4o-mini` (~$0.001 per resume parse)

2. **SerpAPI** — https://serpapi.com
   - Used for: Google Jobs, LinkedIn, Wellfound, Company Pages
   - Free tier: 100 searches/month; Paid: $50/mo for 5,000

3. **USAJobs** — https://developer.usajobs.gov/APIRequest/
   - Free API, just needs email + API key registration

4. **Firebase Admin** — Firebase Console → Project Settings → Service Accounts → Generate Key

### Run

```bash
# Development
npm run dev

# Production
npm run build && npm start
```

## Deployment (Railway / Render / Fly.io)

### Railway (Recommended — free tier available)
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

Set environment variables in Railway dashboard.

### Docker
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json .
RUN npm ci --only=production
COPY dist/ dist/
CMD ["node", "dist/index.js"]
```

```bash
npm run build
docker build -t jobcomic-backend .
docker run -p 3000:3000 --env-file .env jobcomic-backend
```

## Cron Jobs

| Job | Schedule | Description |
|---|---|---|
| Hourly Job Alert | `0 * * * *` | Fetch new jobs for all users, send push notifications |
| Daily Summary | `0 9 * * *` | Send daily summary at 9 AM |

Notifications sent via **Expo Push API** (free, no extra setup).
