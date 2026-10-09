# 📋 ReviewFlow — Enterprise Project Documentation & Mobile App Roadmap

---

## 📌 1. Executive Summary & Product Vision

**ReviewFlow** is an enterprise-grade AI Review Generation, Reputation Protection, and Omnichannel Customer Outreach SaaS platform designed for local, physical, and multi-location businesses (restaurants, clinics, hotels, salons, auto shops, and retail stores).

### Core Problem & Value Proposition
1. **The Positive Review Desert:**
   - Over 90% of satisfied customers leave a business without writing a public review due to *blank-screen paralysis* and keyboard fatigue.
   - **Solution:** ReviewFlow provides a fast, frictionless mobile web questionnaire. Google Gemini AI processes customer-selected facts into an authentic first-person review draft with a 1-click clipboard copy and direct routing to public review platforms.

2. **The 1-Star Public Blindside:**
   - Unhappy customers often post permanent 1-star public Google reviews because they lack a direct, immediate, and private channel to reach the management.
   - **Solution (Reputation Shield):** Customers indicating a 1★ to 3★ experience are redirected to an internal **Private Feedback Shield**. Their grievance goes directly to the manager's private inbox with an instant WhatsApp resolution trigger, preventing public damage while remaining fully compliant with platform guidelines.

---

## 🏛️ 2. Core Functional Modules (Web Application)

| Module | Route | Purpose & Key Features |
|---|---|---|
| **Customer Review Funnel** | `/review/:slug` | Mobile-first customer experience. Selects star rating, answers 2–3 brief questions, generates tailored AI review draft, and copies directly to Google/TripAdvisor. |
| **Reputation Shield & Private Inbox** | `/inbox` | Captures 1–3 star negative feedback internally. Status tracking (`UNRESOLVED` ➔ `CONTACTED` ➔ `RESOLVED`) and 1-tap WhatsApp resolution launcher. |
| **Multi-Platform Destination Hub** | `/destinations` | Central hub managing review destinations: Google Business Profile, TripAdvisor, Yelp, Facebook, Trustpilot, and Zomato. |
| **Printable Standee Studio** | `/qr-studio` | Visual print designer generating print-ready PDFs for A5 Table Tents, Acrylic Counter Stands, Window Stickers, and Bill Slips with live preview. |
| **Omnichannel Outreach** | `/invites` | Review invitation dispatch via 1-click WhatsApp web links, native SMS triggers, Email mailto links, and CSV bulk campaign imports. |
| **Staff Attribution & Leaderboard** | `/staff` | Attributed QR codes per staff member (`?staff=ID`), tracking ratings, review counts, points, and team leaderboard standings. |
| **Live Reviews Sync & AI Auto-Pilot** | `/live-reviews` | Real-time review feed, automated sentiment analysis, and continuous AI Auto-Pilot generating personalized responses with keyword injection. |
| **Local SEO & Keywords Booster** | `/seo-keywords` | Extracts high-intent dish/service keywords from reviews and injects target local SEO keywords into review drafts to boost Google Local 3-Pack rankings. |
| **Embeddable Social Proof Widgets** | `/widgets` | Web embed widgets (floating review badge, social proof popup, and footer CTA banner) with copyable `<script>` integration. |
| **SaaS Monetization & Quota Engine** | `/billing` | Stripe-ready 4-tier subscription billing (Free, Starter, Pro, Enterprise) with dynamic review quotas, standee limits, and real-time usage meters. |
| **Authentication & Onboarding** | `/auth`, `/onboarding` | Supabase Authentication, Google Business Profile OAuth, and self-guided business setup wizard. |

---

## 🛠️ 3. Technology Stack & Architecture

### Web Frontend:
- **Framework & Runtime:** React 19, TypeScript 5.7
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS 3.4
- **Icons:** Lucide React
- **Routing:** React Router DOM 7
- **Schema Validation:** Zod

### Backend & Cloud Infrastructure:
- **Database:** Supabase (PostgreSQL 15)
- **Security:** Row Level Security (RLS) policies on all tables
- **Authentication:** Supabase Auth (Email/Password & Google OAuth)
- **AI Processing:** Google Gemini API (orchestrated via secure Supabase Edge Functions)
- **Integrations:** Google Business Profile API v1

### Testing & Code Quality:
- **Test Framework:** Node.js Native Test Runner (`node --test`)
- **Coverage:** 50/50 passing unit and integration tests across validation, security, and core business logic.

---

## 🗄️ 4. Database Schema Overview

1. **`profiles`**: User authentication profiles, roles, and administrative flags.
2. **`businesses`**: Core business entity records (name, slug, category, logo, phone, address, settings).
3. **`questions`**: Dynamic questionnaire presets and custom business prompts.
4. **`reviews`**: Audit log of generated reviews, ratings, platforms, and staff attribution.
5. **`private_feedback`**: Internal 1–3 star customer complaints, contact info, notes, and resolution statuses.
6. **`staff_members`**: Employee roster with attributed QR tokens and performance metrics.
7. **`review_destinations`**: Target review platforms, URLs, and active toggle states.
8. **`seo_keywords`**: Target keyword inventory (services, dishes, neighborhood landmarks).
9. **`subscriptions`**: Billing status, plan tiers, and monthly quota allowances.

---

## 📱 5. Mobile Application Roadmap (`/app` Directory)

The designated workspace directory for the mobile application has been created at:
- **Directory Path:** `c:\MY_ALL_ITEM\my all app\review-assistant\app`

### Target Audience & Purpose of the Mobile App:
The mobile application will serve as a **Business Owner & Manager Command Center** on iOS and Android devices.

### Planned Mobile Features:
1. **Instant Push Notifications:**
   - Real-time alert as soon as a customer submits a 1–3 star negative feedback.
2. **1-Tap WhatsApp Customer Outreach:**
   - Immediately initiate a WhatsApp chat with dissatisfied customers directly from the push notification.
3. **Counter QR Code Display:**
   - Full-screen high-contrast QR display for counter staff to show customers instantly at billing/checkout.
4. **Live Review Feed & Rapid AI Replies:**
   - Approve or edit AI-suggested review responses on the go.
5. **Real-time Staff Performance:**
   - Quick daily scorecards and waiter review counts.

### Recommended Mobile Technology Options:
- **Option A (React Native / Expo):** Native mobile app sharing TypeScript models and Supabase client logic directly with the existing codebase.
- **Option B (Capacitor / Ionic):** Wraps existing mobile-responsive web views into native Android/iOS binaries with minimal friction.
- **Option C (Flutter):** High-performance cross-platform native UI with Dart.

---

## 📂 6. Repository Structure

```text
review-assistant/
├── app/                      <-- [NEW] Dedicated workspace for Mobile App development
├── src/
│   ├── components/           <-- Reusable UI components & navigation
│   ├── context/              <-- Auth, Business, and Notification Contexts
│   ├── data/                 <-- Preset questions & business categories
│   ├── features/             <-- Core feature modules (billing, seo, staff, etc.)
│   ├── lib/                  <-- Supabase, Gemini AI, and Google APIs
│   ├── pages/                <-- Route page views (Dashboard, Review, Inbox, etc.)
│   └── types/                <-- TypeScript interfaces & types
├── supabase/                 <-- Database migrations, RLS policies, seed data
├── tests/                    <-- Automated test suite (50 tests)
├── PROJECT_DOCUMENTATION.md  <-- This documentation file
└── README.md                 <-- Comprehensive technical repository manual
```

---

## 🔒 7. Current Project Status

- ✅ **`app`** directory successfully created and ready for mobile code.
- ✅ Full English project documentation generated in **[PROJECT_DOCUMENTATION.md](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/PROJECT_DOCUMENTATION.md)**.
- ⏸️ No extraneous code modifications have been made.
- 🔜 Ready for the next phase: Selecting the mobile framework and initializing the mobile app inside `/app`.
