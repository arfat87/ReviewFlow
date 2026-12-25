<div align="center">

<img src="docs/images/hero-banner.jpg" alt="ReviewFlow Growth OS — Open-Source AI Reputation, Daily Social Auto-Post & Multi-Tenant SaaS Platform" width="100%" />

# 🌟 ReviewFlow Growth OS

### **Open-Source 2-Tier AI Reputation, Daily Instagram & Facebook Auto-Post & Multi-Tenant SaaS Platform**

*Turn real customer experiences into genuine Google reviews, automate daily local social media marketing, dominate Google Maps search keywords, and operate an entire SaaS business from one unified platform.*

<p>
  <a href="https://github.com/arfat87/ReviewFlow/stargazers"><img src="https://img.shields.io/github/stars/arfat87/ReviewFlow?style=for-the-badge&logo=github&color=6366f1" alt="GitHub Stars" /></a>
  <a href="https://github.com/arfat87/ReviewFlow/network/members"><img src="https://img.shields.io/github/forks/arfat87/ReviewFlow?style=for-the-badge&logo=git&color=10b981" alt="GitHub Forks" /></a>
  <a href="https://github.com/arfat87/ReviewFlow/issues"><img src="https://img.shields.io/github/issues/arfat87/ReviewFlow?style=for-the-badge&color=f59e0b" alt="Open Issues" /></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-Welcome-10b981?style=for-the-badge&logo=github" alt="PRs Welcome" /></a>
  <a href="web/tests/"><img src="https://img.shields.io/badge/Tests-62%2F62%20Passing-22c55e?style=for-the-badge&logo=checkmarx" alt="62/62 Tests Passing" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/Android-Kotlin%20%2F%20SDK%2034-3DDC84?logo=android&logoColor=white" alt="Android Kotlin" />
  <img src="https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20RLS-3ECF8E?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Google%20Gemini-Text%20%26%20Imagen-4285F4?logo=google&logoColor=white" alt="Google Gemini" />
  <img src="https://img.shields.io/badge/Meta%20Graph-IG%20%26%20FB%20API-0668E1?logo=meta&logoColor=white" alt="Meta Graph API" />
  <img src="https://img.shields.io/badge/Stripe-Billing%20%26%20Webhooks-635BFF?logo=stripe&logoColor=white" alt="Stripe" />
</p>

<p>
  <a href="#-product-showcase--screenshots"><strong>📸 Screenshots</strong></a> •
  <a href="#-the-problem-reviewflow-solves"><strong>📖 About</strong></a> •
  <a href="#-2-tier-architecture"><strong>🏗️ Architecture</strong></a> •
  <a href="#-5-minute-quickstart"><strong>🚀 Quickstart</strong></a> •
  <a href="#-looking-for-contributors--we-need-your-help"><strong>🤝 Contribute</strong></a> •
  <a href="#-open-roadmap"><strong>🗺️ Roadmap</strong></a>
</p>

> 🙋‍♂️ **Looking for Contributors!** ReviewFlow is actively seeking open-source developers, Android/Kotlin engineers, UI/UX designers, AI prompt engineers, and QA testers to help scale this platform together. **[Jump to how you can help →](#-looking-for-contributors--we-need-your-help)**

</div>

---

## 📖 What Is ReviewFlow Growth OS?

**ReviewFlow Growth OS** is a full-stack, open-source **2-Tier Multi-Tenant SaaS Platform** purpose-built for physical & multi-location local businesses — including **restaurants, cafes, salons, hotels, clinics, gyms, retail stores, and automotive centers**.

### 🔥 The Problem ReviewFlow Solves

Local businesses face three compounding growth bottlenecks every single day:
1. **The Positive Review Desert** — Over 90% of delighted customers walk out without leaving a Google review because of blank-screen writer's block.
2. **The 1-Star Blindside** — Frustrated guests leave permanent 1★ reviews publicly when they have no fast private line to management — and rushed, defensive owner replies make the damage worse.
3. **Inconsistent Local Marketing** — Busy business owners rarely have time to design daily Instagram/Facebook posts or optimize Google Maps replies for the local search keywords customers actually type.

**ReviewFlow Growth OS** closes the entire loop in one unified ecosystem:

<div align="center">
  <img src="docs/images/growth-flywheel.jpg" alt="The ReviewFlow Growth Loop — Scan QR Standee, AI Review & Shield, Daily IG/FB & Maps SEO, Super-Admin & Analytics" width="100%" />
</div>

- **🏢 Tier 1 — Customer Ecosystem**: Business Owner Web Portal (`web/`), Native Android Storefront App (`app/`), Zero-Login Mobile Review Funnel (`/review/:slug`), and Lightweight Website Embed (`/embed/:slug`).
- **🛡️ Tier 2 — Company Super-Admin Control Panel (`/admin/*`)**: Internal RBAC-guarded operations console with multi-tenant customer overrides, live cross-platform error telemetry, 1-click failed job retries, a 3-pane customer support helpdesk, and global platform kill-switches.

---

## 📸 Product Showcase & Screenshots

### 1. Customer Web Portal — Overview & Conversion Funnel (`web/`)

Track QR scans, AI draft conversions, Google clicks, and local keyword rankings across multiple store locations from a clean, responsive dashboard.

<table>
  <tr>
    <td width="50%">
      <img src="docs/images/web-landing.png" alt="ReviewFlow Public Marketing Landing Page" width="100%" />
      <p align="center"><strong>Public Marketing Landing Page (<code>/</code>)</strong><br/><em>Ethical review positioning: zero fake reviews, zero gating, full customer control.</em></p>
    </td>
    <td width="50%">
      <img src="docs/images/web-dashboard.png" alt="ReviewFlow Business Owner Dashboard" width="100%" />
      <p align="center"><strong>Business Owner Command Dashboard (<code>/dashboard</code>)</strong><br/><em>Real-time QR scans, 4-stage conversion funnel, and active Maps SEO keywords.</em></p>
    </td>
  </tr>
</table>

---

### 2. Daily AI Instagram & Facebook Auto-Post Hub (`/social-autopost`)

Connect Instagram Business & Facebook Pages via Meta OAuth, pick **Gemini/Imagen AI visuals** or rotate real photos from the **Business Photo Library**, preview live feed mockups, and publish daily on autopilot across 8 business categories.

<div align="center">
  <img src="docs/images/web-social-autopost.png" alt="Daily AI Instagram & Facebook Auto-Post Studio" width="100%" />
  <p><em>AI Creative & Caption Composer with live Instagram/Facebook feed preview, Meta OAuth token health, and scheduled publishing queue.</em></p>
</div>

---

### 3. Google Maps Search Keywords & Local SEO Hub (`/seo-keywords`)

Pull real monthly search queries from the **Google Business Profile Performance API**, combine them with auto-extracted dish/service mentions from customer reviews, and test local visibility in the **Google Local 3-Pack Rank Simulator**.

<div align="center">
  <img src="docs/images/web-seo-keywords.png" alt="Google Maps Search Keywords & Local SEO Hub" width="100%" />
  <p><em>Google Maps Verified search impressions, trend deltas, priority targets, and automated SEO keyword tracking.</em></p>
</div>

---

### 4. Live Reviews, Bad-Review De-Escalation, Reputation Shield & QR Standees

- **Smart Bad-Review De-Escalation (`/live-reviews`)**: Auto-replies to happy 4–5★ reviews with local SEO keywords while **holding 1–3★ reviews for 1-tap owner approval** with calm, empathetic apologies (strictly suppressing promotional SEO stuffing).
- **Reputation Shield Inbox (`/inbox`)**: Ethically intercepts 1–3★ feedback privately with instant WhatsApp & Email manager alerts so issues get resolved in minutes.
- **Printable QR Standee Studio (`/qr-studio`)**: Generates campaign-tracked QR codes and print-ready PDFs for A5 Table Tents, Acrylic Counter Stands, Window Decals, and Bill Slips.

<div align="center">
  <img src="docs/images/web-live-reviews.png" alt="Live Google Reviews & Bad-Review De-Escalation Engine" width="100%" />
  <p><em>AI Auto-Pilot with Bad-Review Policy selector (<code>Auto 4–5★ + Approve 1–3★</code> vs <code>Full Auto</code>) and complaint-topic detection.</em></p>
</div>

<table>
  <tr>
    <td width="50%">
      <img src="docs/images/web-reputation-shield.png" alt="Reputation Shield Private Feedback Inbox" width="100%" />
      <p align="center"><strong>Reputation Shield Inbox (<code>/inbox</code>)</strong><br/><em>Triage private complaints with 1-click WhatsApp outreach & resolution status tracking.</em></p>
    </td>
    <td width="50%">
      <img src="docs/images/web-qr-studio.png" alt="QR Studio & Printable Standee Generator" width="100%" />
      <p align="center"><strong>QR Standee Studio (<code>/qr-studio</code>)</strong><br/><em>Campaign-level scan/draft/Google analytics with SVG export & PDF Standee Studio.</em></p>
    </td>
  </tr>
</table>

---

### 5. Zero-Login Mobile Review Funnel & Native Android App (`app/`)

Guests scan a counter QR standee on their phone (zero login required), tap quick experience chips in under 30 seconds, and post an authentic review. Meanwhile, storefront staff run daily operations from the **Native Kotlin Android App** with offline QR generation, 2-way Supabase sync, and native WhatsApp/Dialer integration via `AndroidBridge`.

<table>
  <tr>
    <td width="20%" align="center">
      <img src="docs/images/mobile-customer-funnel.png" alt="Zero-Login Mobile Customer Review Funnel" width="100%" />
      <br/><strong>Mobile Funnel</strong><br/><sub><code>/review/:slug</code></sub>
    </td>
    <td width="20%" align="center">
      <img src="docs/images/android-dashboard.png" alt="Android App Storefront Dashboard" width="100%" />
      <br/><strong>Android Home</strong><br/><sub>Live KPIs & Alerts</sub>
    </td>
    <td width="20%" align="center">
      <img src="docs/images/android-standee-qr.png" alt="Android App Counter QR Standee Mode" width="100%" />
      <br/><strong>Counter Standee</strong><br/><sub>Offline QR + Staff ID</sub>
    </td>
    <td width="20%" align="center">
      <img src="docs/images/android-reputation-shield.png" alt="Android App Reputation Shield Inbox" width="100%" />
      <br/><strong>Shield Inbox</strong><br/><sub>1-Tap WhatsApp Save</sub>
    </td>
    <td width="20%" align="center">
      <img src="docs/images/android-ai-reviews.png" alt="Android App AI Auto-Pilot Reviews" width="100%" />
      <br/><strong>AI Reviews</strong><br/><sub>1-Tap Reply Approval</sub>
    </td>
  </tr>
</table>

---

### 6. Tier 2: Company Super-Admin Control Panel (`/admin/*`)

Completely code-split from customer bundles and guarded by strict PostgreSQL RLS + `SUPER_ADMIN` / `SUPPORT_AGENT` RBAC, the internal **ReviewFlow Ops Console** gives SaaS founders full control over every tenant.

<div align="center">
  <img src="docs/images/web-admin-panel.png" alt="ReviewFlow Ops — Company Super-Admin Command Center" width="100%" />
  <p><em>Master Operations Command Center (<code>/admin</code>) — Live MRR, active businesses, daily auto-post health, unresolved crashes, and 5-service latency pings.</em></p>
</div>

<table>
  <tr>
    <td width="50%">
      <img src="docs/images/web-admin-errors.png" alt="Live Error Monitor & 1-Click Job Retry Console" width="100%" />
      <p align="center"><strong>Live Error Monitor & Failed Jobs (<code>/admin/errors</code>)</strong><br/><em>Real-time crash stream from Android, Web & Edge Functions with 1-Click Retry & Reconnect Alerts.</em></p>
    </td>
    <td width="50%">
      <img src="docs/images/web-admin-support.png" alt="3-Pane Company Support Team Helpdesk" width="100%" />
      <p align="center"><strong>3-Pane Support Helpdesk (<code>/admin/support</code>)</strong><br/><em>Customer chat, internal team notes, canned replies & live tenant OAuth diagnostics.</em></p>
    </td>
  </tr>
</table>

---

## 🏗️ 2-Tier Architecture

```mermaid
flowchart TB
    subgraph TIER1["TIER 1: CUSTOMER ECOSYSTEM (Business Owners & Guests)"]
        ANDROID["Android Mobile App (app/)<br/>Kotlin SDK 34 • 5 Tabs • AndroidBridge<br/>Supabase JWT Auth • Offline Write Queue"]
        BIZWEB["Customer Web Portal (web/)<br/>React 19 + TS • Social Auto-Post • SEO<br/>Live Reviews • Standee Studio • Billing"]
        FUNNEL["Public Funnel & Embed<br/>/review/:slug & /embed/:slug<br/>Zero-Login Mobile Web + ?staff Tracking"]
    end

    subgraph TIER2["TIER 2: COMPANY SUPER-ADMIN CONSOLE (web/ /admin/*)"]
        ADMIN["Super-Admin & Support Ops<br/>/admin • /admin/customers • /admin/errors<br/>/admin/support • /admin/settings (RBAC)"]
    end

    subgraph CLOUD["SHARED BACKEND (Supabase PostgreSQL + 9 Edge Functions + Storage)"]
        DB[("PostgreSQL + Strict RLS<br/>6 Sequential Migrations<br/>Storage: business-media")]
        EF_AI["generate-review & social-autopost<br/>(Gemini Text + Imagen AI)"]
        EF_META["meta-social<br/>(Meta OAuth + IG/FB Publisher)"]
        EF_GBP["google-business<br/>(Maps Keywords + Reviews + Replies)"]
        EF_BILL["stripe-checkout & stripe-webhook<br/>(HMAC-SHA256 Verified Billing)"]
        EF_OPS["admin-ops, send-manager-alert & track-analytics"]
    end

    subgraph EXT["EXTERNAL INTEGRATIONS"]
        META["Instagram Graph & Facebook Pages API"]
        GOOGLE["Google Business Profile & Performance API"]
        GEMINI["Google Gemini & Imagen AI"]
        STRIPE["Stripe Payments"]
        ALERTS["Resend Email & Twilio WhatsApp"]
    end

    ANDROID <--> DB
    BIZWEB <--> DB
    FUNNEL --> DB
    TIER2 <--> DB

    BIZWEB --> EF_AI & EF_META & EF_GBP & EF_BILL
    TIER2 --> EF_OPS
    ANDROID --> EF_OPS
    FUNNEL --> EF_OPS

    EF_AI <--> GEMINI
    EF_META <--> META
    EF_GBP <--> GOOGLE
    EF_BILL <--> STRIPE
    EF_OPS --> ALERTS
```

---

## 🧩 Complete Feature Matrix (12 Growth OS Modules)

| # | Module | Route | What It Does |
|:-:|:---|:---|:---|
| **1** | **Daily Social Auto-Post** | `/social-autopost` | Meta OAuth (IG Business + FB Page), Gemini/Imagen creative studio, Photo Library rotation, daily cron scheduler & retry. |
| **2** | **Google Maps SEO Keywords** | `/seo-keywords` | Syncs real Google Maps monthly search impressions, extracts dish/service mentions, and runs a Local 3-Pack SERP simulator. |
| **3** | **Live Reviews & De-Escalation** | `/live-reviews` | Syncs live Google reviews, enforces `Auto 4–5★ + Approve 1–3★` safety policy, and crafts empathetic bad-review apologies. |
| **4** | **Reputation Shield Inbox** | `/inbox` | Captures 1–3★ complaints privately with instant Resend Email / Twilio WhatsApp alerts and 1-tap resolution tracking. |
| **5** | **Customer Support Center** | `/support` | In-app ticketing & two-way chat with auto-attached browser/Android diagnostics synced to `/admin/support`. |
| **6** | **Multi-Platform Destinations** | `/destinations` | Routes happy guests to Google, TripAdvisor, Yelp, Facebook, Trustpilot, and Zomato. |
| **7** | **Printable QR Standee Studio** | `/qr-studio` | Campaign SVG QR codes + print-ready PDF designer (A5 Table Tent, Acrylic Stand, Window Decal, Bill Slip). |
| **8** | **Omnichannel Invites** | `/invites` | 1-click WhatsApp, SMS, Email outreach and CSV bulk campaign invite templates. |
| **9** | **Staff Attribution Leaderboard** | `/staff` | Per-staff QR codes (`?staff=ID`), atomic RPC counters, and Gold/Silver/Bronze employee rankings. |
| **10** | **Website Embed Widgets** | `/widgets` | Copyable floating badge, modal, banner CTA, and lightweight `/embed/:slug` iframe snippets. |
| **11** | **4-Tier Stripe SaaS Billing** | `/billing` | Free ($0), Starter ($29), Growth Pro ($79), and Enterprise ($199) plans with HMAC-verified Stripe webhooks. |
| **12** | **Funnel Analytics & Onboarding** | `/analytics`, `/onboarding` | 7-stage conversion telemetry (`SCAN` → `GOOGLE`), Google Business discovery wizard & custom Question Builder. |

---

## 🛡️ Security Hardening & Tech Stack

<details>
<summary><strong>🔒 Click to inspect Security Architecture, 6 SQL Migrations & 9 Edge Functions</strong></summary>

### Security Highlights
- **Zero OAuth Token Exposure**: `encrypted_access_token` & `encrypted_refresh_token` on `google_oauth_connections` and `social_oauth_connections` have `REVOKE SELECT` from `anon` and `authenticated`; only `service_role` Edge Functions access them.
- **Anti-Privilege-Escalation RBAC**: `profiles.role` (`CUSTOMER`, `SUPPORT_AGENT`, `SUPER_ADMIN`) and `is_suspended` revoke client `UPDATE`; `SECURITY DEFINER` helpers (`is_company_staff()`, `is_super_admin()`) prevent RLS recursion.
- **Tamper-Proof Billing**: Client `UPDATE` on `subscriptions` is disabled; plan upgrades flow strictly through HMAC-SHA256 verified `stripe-webhook` or `SUPER_ADMIN` `admin-ops`.
- **Prompt Injection & URL Guards**: Strips HTML, redacts prompt-injection strings, caps customer input length, validates UUIDs, and enforces HTTPS + whitelisted review domains.

### Database Migrations (`supabase/migrations/`)
1. `20260928000001_init.sql` — Multi-tenant core (`profiles`, `businesses`, `business_settings`, `review_questions`, `qr_campaigns`, `review_sessions`, `subscriptions`).
2. `20260928000002_reviewflow_funnel.sql` — 7-stage funnel telemetry & `increment_campaign_metric` RPC.
3. `20260928000003_google_business_profile.sql` — GBP linking fields & `google_oauth_connections`.
4. `20261006000004_pro_saas_expansion.sql` — `private_feedbacks`, `business_staff`, `business_review_destinations`, `synced_reviews`.
5. `20261010000005_search_keywords.sql` — `search_keywords` table & composite business indexes.
6. `20261211000006_growth_os_and_admin_panel.sql` — RBAC, column-level revokes, `business-media` bucket, and 9 Growth OS / Admin tables (`social_oauth_connections`, `social_autopost_settings`, `business_media_assets`, `social_posts`, `system_error_logs`, `automation_jobs`, `support_tickets`, `support_ticket_messages`, `platform_config`).

### Supabase Edge Functions (`supabase/functions/`)
`generate-review` • `google-business` • `meta-social` • `social-autopost` • `admin-ops` • `stripe-checkout` • `stripe-webhook` • `send-manager-alert` • `track-analytics`

### Repository Layout
```text
ReviewFlow/
├── web/                  # React 19 + TypeScript + Vite + Tailwind (Customer Portal + /admin/*)
│   ├── src/features/     # Modular Growth OS & Super-Admin feature modules
│   ├── src/pages/        # Core pages, Public Funnel (/review/:slug) & Embed (/embed/:slug)
│   └── tests/            # 5 Node.js test suites (62/62 passing)
├── app/                  # Native Android Operations App (Kotlin, SDK 34, AndroidBridge, offline QR)
├── supabase/             # 6 sequential PostgreSQL/RLS migrations + 9 Deno Edge Functions
├── docs/images/          # Product screenshots & visual assets
├── CONTRIBUTING.md       # Contributor onboarding, coding standards & PR checklist
└── PROJECT_DOCUMENTATION.md  # Deep engineering & architecture reference
```

</details>

---

## 🚀 5-Minute Quickstart

### ⚡ Option A: Run Locally in 60 Seconds (Zero API Keys Needed!)

ReviewFlow includes a built-in **Zero-Crash Local Simulator** and a dev-only **Role Switcher** (`CUSTOMER` / `SUPPORT_AGENT` / `SUPER_ADMIN`) so contributors can explore and test both Tier 1 and Tier 2 immediately without setting up any external API keys:

```bash
# 1. Clone the repository
git clone https://github.com/arfat87/ReviewFlow.git
cd ReviewFlow/web

# 2. Install dependencies
npm install

# 3. Start the dev server with Local Simulator enabled
VITE_ENABLE_LOCAL_DEV_FALLBACK=true npm run dev
```

Open `http://localhost:5173` (or the Vite URL printed in your terminal). Try:
- Customer Dashboard: `/dashboard`
- Daily IG/FB Auto-Post: `/social-autopost`
- Google Maps SEO Keywords: `/seo-keywords`
- Super-Admin Control Panel: `/admin`
- Public Mobile Review Funnel: `/review/limra-restaurant`

### 🧪 Run Tests & Production Build

```bash
cd web
npm test            # Runs all 5 suites — 62/62 tests passing in <1s
npx tsc --noEmit    # Strict TypeScript type-check
npm run build       # Production Vite build
```

<details>
<summary><strong>☁️ Option B: Full Cloud Supabase & Android APK Setup</strong></summary>

#### 1. Frontend Environment (`web/.env`)
Copy `web/.env.example` to `web/.env`:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_PUBLIC_URL=https://app.yourdomain.com
VITE_META_APP_ID=your-meta-app-id
VITE_ENABLE_LOCAL_DEV_FALLBACK=false
```

#### 2. Server-Side Supabase Secrets & Deploy
```bash
supabase secrets set \
  GEMINI_API_KEY=... \
  GOOGLE_CLIENT_ID=... \
  GOOGLE_CLIENT_SECRET=... \
  META_APP_ID=... \
  META_APP_SECRET=... \
  META_REDIRECT_URI=https://app.yourdomain.com/social-autopost \
  STRIPE_SECRET_KEY=sk_live_... \
  STRIPE_WEBHOOK_SECRET=whsec_... \
  RESEND_API_KEY=re_... \
  TWILIO_ACCOUNT_SID=AC... \
  TWILIO_AUTH_TOKEN=... \
  CRON_SECRET=...

supabase db push
supabase functions deploy generate-review google-business meta-social social-autopost admin-ops stripe-checkout stripe-webhook send-manager-alert track-analytics
```

#### 3. Build Android APK (`app/`)
Requires Android SDK 34 & Java 17+:
```bash
cd app
./gradlew assembleDebug    # Windows: .\gradlew.bat assembleDebug
adb install -r app/app/build/outputs/apk/debug/app-debug.apk
```

</details>

---

## 🤝 Looking for Contributors — We Need Your Help!

**ReviewFlow Growth OS** started with a bold goal: build an **open-source, production-grade alternative** to expensive \$300+/month reputation & local marketing SaaS tools — and give small businesses worldwide real AI superpowers.

Building a multi-platform ecosystem (React Web + Kotlin Android + Supabase Edge Functions + AI + Social APIs) is a huge journey, and **I would genuinely love your help!** Whether you're a seasoned engineer, an Android developer, a UI/UX designer, or making your very first open-source PR — **there is a place for you here.**

### 🎯 Where You Can Help Right Now

| Area | What Needs Building | Skills | Level |
|:---|:---|:---|:---:|
| 🎨 **Frontend & UI Polish** | Responsive navbar spacing fix at `1280px–1440px`, dark mode for Customer Portal, drag-and-drop Standee PDF templates | React, Tailwind CSS | 🟢 Good First Issue |
| 🌍 **Multi-Language (i18n)** | Full localization for the Public Customer Funnel (`/review/:slug`) in Hindi, Spanish, Arabic, French, and German | React, TypeScript | 🟢 Good First Issue |
| 📱 **Mobile Engineering** | Native Jetpack Compose migration for `app/`, push notifications (FCM) for 1–3★ alerts, or an iOS / Flutter companion app | Kotlin, Android, Flutter/Swift | 🟡 Intermediate |
| ⚡ **Backend & Integrations** | Direct WhatsApp Business Cloud API webhook, Yelp/TripAdvisor live review sync, and automated `pg_cron` setup scripts | Deno, TypeScript, PostgreSQL | 🟡 Intermediate |
| 🤖 **AI & Prompt Engineering** | Multi-provider LLM support (OpenAI, Claude, Ollama local models) alongside Gemini + improved category-specific review prompts | LLM APIs, Prompt Design | 🟡 Intermediate |
| 🧪 **Testing & DevOps** | End-to-end Playwright test suite, GitHub Actions CI workflow (lint + test + build), and Docker Compose / 1-click deploy templates | Playwright, GitHub Actions, Docker | 🟢 Good First Issue |
| 📖 **Docs & Community** | Setup video walkthroughs, self-hosting deployment guides (Vercel/Netlify/Supabase), and issue templates | Markdown, Technical Writing | 🟢 Good First Issue |

### 🛠️ How to Make Your First Contribution

1. **Star & Fork** the repository (`arfat87/ReviewFlow`).
2. **Pick an issue** from the [Issues tab](https://github.com/arfat87/ReviewFlow/issues) or open a new one with your idea!
3. **Create a feature branch**:
   ```bash
   git checkout -b feat/your-awesome-feature
   ```
4. **Run locally & verify tests pass**:
   ```bash
   cd web && npm test && npx tsc --noEmit && npm run build
   ```
5. **Open a Pull Request** with a short summary (and screenshots for UI changes!).

👉 Read our full **[CONTRIBUTING.md](CONTRIBUTING.md)** for code style guidelines, PR checklists, and architecture tips.

---

## 🗺️ Open Roadmap

- [x] **v1.0** — 2-Tier SaaS Architecture (Customer Portal + Company Super-Admin Control Panel)
- [x] **v1.0** — Daily AI Instagram & Facebook Auto-Post Engine + Photo Library
- [x] **v1.0** — Google Maps Search Keywords Sync + Bad-Review De-Escalation Engine
- [x] **v1.0** — Native Android Storefront App (`app/`) with Offline QR & `AndroidBridge`
- [x] **v1.0** — 62/62 Automated Unit & Security Tests
- [ ] **v1.1** — GitHub Actions CI/CD, Playwright E2E Suite & Responsive Navbar Polish
- [ ] **v1.2** — Multi-LLM Provider Adapter (Gemini + OpenAI + Claude + Local Ollama)
- [ ] **v1.3** — Customer Portal Dark Mode & Multi-Language Public Review Funnel (i18n)
- [ ] **v1.4** — WhatsApp Business Cloud API Native Templates & Push Notifications (FCM)
- [ ] **v2.0** — Cross-Platform iOS Companion App & White-Label Agency Mode

---

## ❤️ Show Your Support & Contributors

If you believe in open-source tools for local businesses, **please consider giving ReviewFlow a ⭐ Star** — it helps more contributors discover the project!

<div align="center">
  <a href="https://github.com/arfat87/ReviewFlow/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=arfat87/ReviewFlow" alt="ReviewFlow Contributors" />
  </a>
</div>

---

## 📄 License

This project is open-source and licensed under the **MIT License**.

<div align="center">
  <p><strong>Built with ❤️ by <a href="https://github.com/arfat87">@arfat87</a> & the Open-Source Community</strong></p>
  <p><em>ReviewFlow Growth OS — Turn Real Experiences into Genuine Reviews, Daily Social Growth & Effortless Operations.</em></p>
</div>
