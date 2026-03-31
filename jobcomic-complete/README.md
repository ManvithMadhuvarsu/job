# JobComic — AI-Powered Universal Job Hunter

A comic-style React Native app (iOS + Android) that aggregates job listings from 50+ portals, parses resumes with AI, calculates ATS scores, and sends hourly job match notifications.

## 🎨 Design System
- **Comic aesthetic**: Bold black borders, chunky shadows, bold typography
- **Colors**: Teal (#00B4A2), Hot Pink (#FF3D9A), Electric Yellow (#FFE135)
- **Font**: Nunito (Black/Bold/Medium weights)
- **Components**: ComicCard, ComicButton, ATSRing — all with press animations

## 🏗️ Architecture

```
App.tsx                          → Root with Auth guard
src/
├── screens/
│   ├── auth/                    → Welcome, Login, Register
│   ├── home/DashboardScreen     → Job feed + ATS snapshot
│   ├── search/SearchScreen      → Multi-portal job search
│   ├── jobs/                    → JobDetail, SavedJobs
│   ├── resume/                  → ResumeList, Upload, ATSScore
│   └── profile/ProfileScreen    → Settings + notifications
├── components/
│   ├── common/                  → ComicCard, ComicButton, ATSRing
│   └── cards/JobCard
├── services/
│   ├── firebase.ts              → Auth + Firestore + Storage
│   ├── authService.ts           → Login/Register/Logout
│   ├── resumeService.ts         → Upload + Parse + ATS
│   ├── aiService.ts             → OpenAI/Gemini proxy calls
│   ├── jobSearchService.ts      → Multi-portal aggregation
│   └── notificationService.ts  → Push + Background fetch
├── store/
│   ├── authStore.ts             → Zustand auth state
│   └── jobStore.ts              → Zustand jobs state
├── navigation/RootNavigator.tsx → All navigation
├── constants/theme.ts           → Design tokens
└── types/index.ts               → All TypeScript types
```

## 🚀 Setup

### 1. Clone & Install
```bash
git clone <your-repo>
cd jobcomic
npm install
```

### 2. Environment Variables
```bash
cp .env.example .env
```
Fill in all values in `.env`

### 3. Firebase Setup
1. Create a Firebase project at console.firebase.google.com
2. Enable Authentication (Email/Password)
3. Enable Firestore Database
4. Enable Storage
5. Copy config to `.env`

### 4. Backend API (Required for full functionality)
The app calls a backend for:
- **Resume parsing**: POST `/resume/parse` — takes PDF URL, returns `ParsedResume`
- **ATS scoring**: POST `/resume/ats-score` — returns `ATSScore`
- **Job search**: POST `/jobs/search` — aggregates from SerpAPI, RapidAPI, Playwright scrapers
- **Match scoring**: POST `/jobs/match-score`

**Recommended backend stack**: Node.js + Express + SerpAPI + Playwright + pdf-parse + OpenAI

```bash
# Backend env vars needed:
OPENAI_API_KEY=your_openai_key
SERPAPI_KEY=your_serpapi_key       # For Google Jobs, LinkedIn, Indeed
RAPIDAPI_KEY=your_rapidapi_key     # For additional job portals
```

**SerpAPI** covers: Google Jobs, LinkedIn, Indeed, Glassdoor, ZipRecruiter

**Additional portals** (direct API or Playwright scraping):
- Naukri, Monster, Dice, SimplyHired
- Remote: RemoteOK, WeWorkRemotely, Remote.co
- Government: USAJobs.gov API (free)
- Startup: Wellfound API
- Company career pages: Playwright headless browser

### 5. Run
```bash
# Development
npx expo start

# iOS
npx expo run:ios

# Android
npx expo run:android
```

## 📱 Screens

| Screen | Description |
|---|---|
| Welcome | Comic splash with mascot + feature highlights |
| Login / Register | Auth with form validation |
| Dashboard | Job feed, ATS snapshot, portal badges |
| Search | Multi-portal search with filters (date, work type, sector) |
| Job Detail | Full job info + apply link + match score |
| Resume List | All uploaded resumes with ATS scores |
| Resume Upload | File picker with upload progress |
| ATS Score | Animated score ring, breakdown, improvements |
| Saved Jobs | Bookmarked jobs |
| Profile | Notification settings + preferences |

## 🔔 Notifications & Background Fetch
- **Background task** runs every hour via `expo-background-fetch`
- Fetches jobs matching resume keywords from last 24 hours
- Sends push notification with count of new matches
- Daily summary notification at 9 AM

## 🌐 Job Portals Covered
LinkedIn · Indeed · Glassdoor · Google Jobs · Naukri · Monster · Dice · ZipRecruiter · SimplyHired · AngelList/Wellfound · RemoteOK · We Work Remotely · Remote.co · USAJobs · State government portals · Direct company career pages (Fortune 500, mid-size, startups)

## 📦 Deployment

### EAS Build
```bash
npm install -g eas-cli
eas login
eas build --platform all
```

### App Store Checklist
- [ ] Update `app.json` with real bundle ID and version
- [ ] Add app icons (1024x1024 PNG)
- [ ] Add splash screen
- [ ] Configure iOS privacy manifest
- [ ] Set up Android signing
- [ ] Add app store descriptions
