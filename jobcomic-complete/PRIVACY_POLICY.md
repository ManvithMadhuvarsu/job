# Privacy Policy for JobComic

**Effective Date:** January 1, 2025
**Last Updated:** January 1, 2025

## Overview

JobComic ("we," "us," or "our") built the JobComic mobile application. This Privacy Policy explains how we collect, use, and protect your information when you use our app.

---

## Information We Collect

### Information You Provide
- **Account information:** Email address and display name when you register
- **Resume files:** PDF or DOCX files you upload for parsing and ATS scoring
- **Job preferences:** Work type preferences, location preferences, alert settings

### Information Collected Automatically
- **Device push notification token:** To send you job match alerts
- **App usage analytics:** Screens visited, features used (anonymized)
- **Crash reports:** Stack traces when the app encounters errors (no personal data)

### Information We Do NOT Collect
- We do not collect your location beyond what you voluntarily enter
- We do not collect payment information
- We do not sell your data to third parties
- We do not track you across other apps or websites

---

## How We Use Your Information

| Data | Purpose |
|---|---|
| Email + Name | Account authentication and identification |
| Resume files | AI-powered parsing to extract skills, experience, and calculate ATS scores |
| Resume keywords | Matching you with relevant job listings from external job boards |
| Push token | Delivering hourly job match notifications (if enabled) |
| Preferences | Personalizing job search results and notification frequency |

---

## Data Storage and Security

- Account data is stored in **Firebase Firestore** (Google Cloud), a SOC 2 certified platform
- Resume files are stored in **Firebase Storage** with encryption at rest
- All data is transmitted over **HTTPS/TLS**
- Resume files are processed by our backend API and **OpenAI GPT-4** for parsing — no humans read your resume
- We retain your data as long as your account is active. You can delete your account and all associated data at any time from the Profile screen

---

## Third-Party Services

JobComic uses the following third-party services:

| Service | Purpose | Privacy Policy |
|---|---|---|
| Firebase (Google) | Authentication, database, file storage | https://firebase.google.com/support/privacy |
| OpenAI | Resume parsing and ATS scoring | https://openai.com/privacy |
| SerpAPI | Job search aggregation (no personal data sent) | https://serpapi.com/privacy |
| Expo | Push notifications delivery | https://expo.dev/privacy |
| Railway/Render | Backend hosting | See their respective privacy policies |

---

## Your Rights

You have the right to:
- **Access** your data: All your resume and account data is visible in the app
- **Delete** your data: Use the Profile → Delete Account option to permanently remove all data
- **Export** your data: Contact us at privacy@jobcomic.app
- **Opt out** of notifications: Toggle off in Profile → Notifications at any time

---

## Children's Privacy

JobComic is not directed at children under 13 years of age. We do not knowingly collect personal information from children under 13.

---

## Changes to This Policy

We may update this Privacy Policy from time to time. We will notify you of any significant changes via an in-app notification or email.

---

## Contact Us

If you have questions about this Privacy Policy, contact us at:

**Email:** privacy@jobcomic.app
**Website:** https://jobcomic.app/privacy
