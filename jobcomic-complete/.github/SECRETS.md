# GitHub Actions — Required Secrets

Go to your repository → Settings → Secrets and variables → Actions → New repository secret

## Mobile App (Expo/EAS)

| Secret | Where to get it |
|---|---|
| `EXPO_TOKEN` | expo.dev → Account Settings → Access Tokens |
| `CODECOV_TOKEN` | codecov.io → Your repo → Settings |
| `FIREBASE_API_KEY` | Firebase Console → Project Settings → Web App config |
| `FIREBASE_AUTH_DOMAIN` | Firebase Console |
| `FIREBASE_PROJECT_ID` | Firebase Console |
| `FIREBASE_STORAGE_BUCKET` | Firebase Console |
| `FIREBASE_MESSAGING_SENDER_ID` | Firebase Console |
| `FIREBASE_APP_ID` | Firebase Console |
| `BACKEND_URL` | Your Railway/Render deployment URL |

## Backend (Railway)

| Secret | Where to get it |
|---|---|
| `RAILWAY_TOKEN` | railway.app → Account Settings → Tokens |

## Monorepo Setup Note
The CI workflow assumes:
```
/                        ← mobile app root
/backend/                ← backend lives here
```

If you keep them as separate repos, remove the `working-directory: ./backend` lines
and create separate repos/workflows for each.
