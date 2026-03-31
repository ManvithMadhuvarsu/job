# Phase 4 — Deployment Runbook

Complete step-by-step guide to take JobComic from code to live in the App Store and Google Play.

---

## Prerequisites Checklist

- [ ] Apple Developer Account ($99/year) — https://developer.apple.com
- [ ] Google Play Developer Account ($25 one-time) — https://play.google.com/console
- [ ] Expo Account (free) — https://expo.dev
- [ ] Firebase Project set up
- [ ] Railway or Render account for backend
- [ ] Domain purchased (optional but recommended)

---

## Step 1 — Firebase Setup (30 minutes)

### 1a. Create Firebase Project
1. Go to https://console.firebase.google.com
2. Click "Add Project" → Name: `jobcomic-prod`
3. Disable Google Analytics (optional)

### 1b. Enable Authentication
- Authentication → Sign-in method → Email/Password → Enable

### 1c. Enable Firestore
- Firestore Database → Create database → Production mode → `us-central1`
- Add security rules:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /resumes/{resumeId} {
      allow read, write: if request.auth != null &&
        request.auth.uid == resource.data.userId;
      allow create: if request.auth != null;
    }
  }
}
```

### 1d. Enable Storage
- Storage → Get started → Production mode
- Add security rules:
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /resumes/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### 1e. Get Firebase config
- Project Settings → Your apps → Web app → Copy config object
- Fill in `jobcomic/.env` with all EXPO_PUBLIC_FIREBASE_* values

### 1f. Generate Admin SDK key (for backend)
- Project Settings → Service accounts → Generate new private key
- Save as `jobcomic-backend/firebase-admin-key.json` (DO NOT COMMIT)
- Set environment variables from this file

---

## Step 2 — Deploy Backend (20 minutes)

### Option A: Railway (Recommended)
```bash
cd jobcomic-backend

# Copy and fill in env
cp .env.example .env

# Install Railway CLI
npm install -g @railway/cli

# Login and deploy
railway login
railway init  # Select "Empty Project"
railway up

# Set all environment variables in Railway dashboard
# https://railway.app/project/your-project/variables
```

Set these in Railway dashboard:
- `OPENAI_API_KEY`
- `SERPAPI_KEY`
- `USAJOBS_API_KEY` + `USAJOBS_USER_AGENT`
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
- `API_SECRET` (generate: `openssl rand -hex 32`)
- `ALLOWED_ORIGINS` = your frontend URLs
- `NODE_ENV=production`

After deploy, note your Railway URL: `https://jobcomic-backend.up.railway.app`

### Option B: Render
```bash
# Push to GitHub, then in Render dashboard:
# New → Web Service → Connect GitHub repo
# Branch: main
# Root directory: jobcomic-backend
# Build command: npm ci && npm run build
# Start command: node dist/index.js
```

### Verify backend is live:
```bash
curl https://your-backend.up.railway.app/health
# {"status":"ok","timestamp":"..."}
```

---

## Step 3 — Configure Mobile App (10 minutes)

```bash
cd jobcomic
cp .env.example .env
```

Fill in `.env`:
```
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=jobcomic-prod.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=jobcomic-prod
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=jobcomic-prod.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...
EXPO_PUBLIC_BACKEND_URL=https://your-backend.up.railway.app/api
```

Update `app.json`:
- Replace `YOUR_EAS_PROJECT_ID` with real EAS project ID (see Step 4)

---

## Step 4 — EAS Build Setup (15 minutes)

```bash
cd jobcomic

# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Initialize EAS project (auto-generates project ID)
eas init

# Update app.json with the generated projectId from output above
```

### Configure iOS signing
```bash
# EAS can manage certificates automatically
eas credentials  # Follow prompts for iOS

# Or manually: Upload your .p12 and provisioning profiles
```

### Configure Android signing
```bash
# EAS can generate keystore automatically
eas credentials  # Follow prompts for Android

# Store the keystore safely — you need it for ALL future updates
```

---

## Step 5 — Build for Release

### Preview Build (internal testing)
```bash
# Both platforms
eas build --platform all --profile preview

# Follow the EAS dashboard link to download when done (~15 min)
```

### Production Build
```bash
eas build --platform all --profile production
```

---

## Step 6 — App Store (iOS) Submission

### 6a. TestFlight (beta)
```bash
eas submit --platform ios --profile production
# Select "Upload to App Store Connect for TestFlight"
```

In App Store Connect:
- Add internal testers (your team)
- TestFlight → Add External Testers → Submit for Beta Review (~1 day)

### 6b. App Store Release
1. App Store Connect → My Apps → + New App
2. Fill in metadata from `APP_STORE_METADATA.md`
3. Upload screenshots (6 required)
4. Add Privacy Policy URL
5. Fill in Review Notes from metadata file
6. Submit for Review (1-3 days)

---

## Step 7 — Google Play Submission

### 7a. Internal Testing
```bash
eas submit --platform android --profile production
# Follow prompts to upload to Google Play
```

In Google Play Console:
- Internal testing → Create new release → Upload AAB

### 7b. Production Release
- Testing → Closed testing (beta) → Run for 1 week
- Production → Create release → 10% rollout → 100%

---

## Step 8 — Over-the-Air (OTA) Updates

For JS-only changes (no native code), push updates instantly without app store review:

```bash
eas update --branch production --message "Fix search filter bug"
```

Users get the update automatically on next app launch. No App Store approval needed.

---

## Post-Launch Checklist

- [ ] Monitor Firebase Console for auth errors
- [ ] Check Railway logs for backend errors: `railway logs`
- [ ] Set up error monitoring (Sentry — free tier)
- [ ] Configure Firebase Performance Monitoring
- [ ] Set up uptime monitoring for backend (UptimeRobot — free)
- [ ] Reply to early App Store reviews
- [ ] Set up Google Analytics for app (App Store Connect integrates)

---

## Environment Variable Quick Reference

### Mobile `.env`
```
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
EXPO_PUBLIC_BACKEND_URL=https://your-backend.railway.app/api
EXPO_PUBLIC_EAS_PROJECT_ID=
```

### Backend `.env`
```
PORT=3000
NODE_ENV=production
OPENAI_API_KEY=sk-...
SERPAPI_KEY=
USAJOBS_API_KEY=
USAJOBS_USER_AGENT=your@email.com
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
API_SECRET=
ALLOWED_ORIGINS=https://your-domain.com
```

---

## Cost Estimate (Monthly)

| Service | Plan | Cost |
|---|---|---|
| Firebase (Spark) | Free tier | $0 |
| Railway | Starter | $5 |
| OpenAI GPT-4o-mini | ~$0.001/resume | ~$1–10 |
| SerpAPI | Basic (100 searches/month) | $0–$50 |
| USAJobs API | Free | $0 |
| Expo EAS Build | Free tier (30 builds/month) | $0 |
| Total | | ~$5–60/month |

Upgrade Firebase to Blaze plan (pay-as-you-go) when you exceed free tier limits.
