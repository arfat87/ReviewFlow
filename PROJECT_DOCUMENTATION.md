# 📋 ReviewFlow Growth OS — Enterprise Technical Architecture & Platform Documentation

> **Platform Version:** ReviewFlow Growth OS (2-Tier Multi-Tenant SaaS)  
> **Codebase Scope:** Customer Web Portal (`web/`), Company Super-Admin Control Panel (`web/src/features/admin/`), Native Android Operations App (`app/`), and Supabase Backend (`supabase/` — 6 SQL Migrations + 9 Edge Functions).

---

## 📌 1. Executive Summary & 2-Tier Product Vision

**ReviewFlow Growth OS** is a 2-Tier Multi-Tenant SaaS Platform engineered for physical and multi-location businesses (restaurants, salons, hotels, healthcare clinics, gyms, retail stores, service businesses, and auto centers):

1. **Tier 1 — Customer Ecosystem (`web/` + `app/` + Public Funnel & Embeds):**
   - **Frictionless AI Review Generation (`/review/:slug`, `/r/:slug`):** Login-free mobile experience turning customer-confirmed facts into authentic Google/multi-platform review drafts with instant management thank-you auto-replies and staff attribution (`?staff=ID`).
   - **Ethical Negative Feedback Shield (`/inbox` & Mobile `Inbox` tab):** Intercepts 1★–3★ experiences privately, fires instant Resend Email / Twilio WhatsApp manager alerts (`send-manager-alert`), and enables 1-tap WhatsApp or native phone resolution while keeping public Google links accessible.
   - **Daily AI Instagram & Facebook Auto-Posting (`/social-autopost` & Mobile `Social` tab):** Connects Meta Pages & Instagram Business accounts (`meta-social`), generates daily category-tailored visuals (Gemini/Imagen AI or uploaded Business Photo Library in `business-media`) + localized captions/hashtags (`social-autopost`), and publishes automatically.
   - **Google Maps Search Keywords & Smart Bad-Review De-Escalation (`/seo-keywords` & `/live-reviews`):** Syncs live Google Maps search impressions and Google reviews (`google-business`), weaves high-intent local keywords naturally into 4–5★ replies, and switches to an empathetic, non-promotional de-escalation strategy for 1–3★ reviews.
   - **In-App Support Center (`/support` & Mobile Support Modal):** Lets customers file tickets with auto-attached diagnostics and chat directly with the Company Support Team.

2. **Tier 2 — Company Super-Admin Control Panel (`/admin/*`):**
   - Exclusively for internal company staff (`SUPER_ADMIN` and `SUPPORT_AGENT` roles).
   - Provides multi-tenant KPI monitoring (`/admin`), customer & quota overrides (`/admin/customers`), real-time error & failed automation job monitoring with 1-click retry (`/admin/errors`), a 3-pane support helpdesk with live tenant diagnostics (`/admin/support`), and global platform kill-switches (`/admin/settings`).

---

## 🏛️ 2. Complete Web Application Module & Route Map (`web/`)

All routes are configured in [`web/src/App.tsx`](web/src/App.tsx) using `React.lazy` code-splitting so the public customer funnel (`/review/:slug`, `/embed/:slug`) stays lightweight and the Company Super-Admin Panel (`/admin/*`) never ships in customer bundles.

### 2.1 Tier 1 — Customer Business Portal Routes (Protected via `ProtectedRoute`)

| Module | Route(s) | Source File | Purpose & Key Capabilities |
|---|---|---|---|
| **Dashboard Overview** | `/dashboard`, `/dashboard/business/:id` | `web/src/pages/DashboardPage.tsx` | Multi-location KPI cards, recent reviews, shield alerts, and quick actions. |
| **Daily Social Auto-Post** | `/social-autopost` | `web/src/features/social/SocialAutoPostPage.tsx` | Meta OAuth cards (IG Business & FB Page), schedule & language settings (`DAILY`/`ALTERNATE_DAYS`/`WEEKDAYS`, `en`/`hi`/`hinglish`), visual mode (`AI_GENERATED`/`BUSINESS_LIBRARY`/`MIXED`), AI Post Studio with IG/FB mockups, Photo Library uploads, and publishing queue with 1-click Retry. |
| **SEO Keywords & Maps Insights** | `/seo-keywords`, `/dashboard/business/:id/seo` | `web/src/features/seo/SeoKeywordsPage.tsx` | "Sync Google Maps Search Keywords" (`syncGoogleKeywords`), Monthly Search Impressions, trend delta, `Google Maps Verified` badges, auto-extracted dish/service bank, and Local 3-Pack SERP simulator. |
| **Live Reviews & Bad-Review Engine** | `/live-reviews` | `web/src/features/reviews-manager/LiveReviewsPage.tsx` | "Sync Live Google Reviews" (`syncGoogleReviews`), Bad-Review Policy toggle (`Auto 4–5★ + Approve 1–3★` vs `Full Auto 1–5★`), Bad-Review De-Escalation badges, topic detection, and direct Google reply publishing. |
| **Reputation Shield Inbox** | `/inbox` | `web/src/features/private-feedback/PrivateFeedbackInbox.tsx` | 1–3★ private complaint triage (`UNRESOLVED` → `CONTACTED` → `RESOLVED`), sentiment tags, and 1-tap WhatsApp recovery. |
| **Customer Support Center** | `/support` | `web/src/features/support/CustomerSupportPage.tsx` | Raise support tickets (7 categories, 4 priorities, auto-attached diagnostics snapshot) + split-pane ticket tracker & live reply thread. |
| **Multi-Platform Destinations** | `/destinations` | `web/src/features/destinations/DestinationsPage.tsx` | Manages Google, TripAdvisor, Yelp, Facebook, Trustpilot, and Zomato review destinations. |
| **QR & Printable Standee Studio** | `/qr-studio`, `/dashboard/business/:id/qr` | `web/src/pages/QrStudioPage.tsx` & `StandeeStudioModal.tsx` | Campaign QR creation + print-ready PDF designer (A5 Table Tent, Acrylic Counter Stand, Window Decal, Bill Slip). |
| **Omnichannel Invites** | `/invites` | `web/src/features/omnichannel/InvitePage.tsx` | 1-click WhatsApp, SMS, Email `mailto:`, and bulk CSV review invite templates. |
| **Staff Attribution & Leaderboard** | `/staff` | `web/src/features/staff/StaffPage.tsx` | Staff directory, attributed QR URLs (`?staff=ID`), `increment_staff_review` RPC counters, and podium rankings. |
| **Embeddable Social Proof Widgets** | `/widgets` | `web/src/features/widgets/EmbedWidgetPage.tsx` | Copyable floating badge, modal, banner CTA, and lightweight `/embed/:slug` iframe snippets. |
| **4-Tier SaaS Billing** | `/billing` | `web/src/features/billing/BillingPage.tsx` | 4 tiers (`Free $0`, `Starter $29`, `Growth Pro $79`, `Enterprise $199`), monthly review quota meters, and `stripe-checkout` Edge Function integration. |
| **Onboarding, Questions, Reviews, Analytics & Settings** | `/onboarding`, `/questions`, `/reviews`, `/analytics`, `/settings` | `web/src/pages/*.tsx` | Google Business Profile OAuth discovery wizard, 8 industry question presets, historical drafts, 7-stage funnel metrics, and full `business_settings` persistence. |

### 2.2 Tier 1 — Public Zero-Login Customer Routes

| Route(s) | Source File | Capabilities |
|---|---|---|
| `/review/:slug`, `/review/:slug/:campaign`, `/r/:slug`, `/r/:slug/:campaign` | `web/src/pages/CustomerReviewPage.tsx` | Login-free mobile review funnel, `?staff=ID` attribution, public `business_review_destinations` & `business_settings` lookup, unauthenticated instant management auto-reply, atomic `record_extracted_keyword` RPC, UUID-safe private complaint deflection, and zero owner UI leakage. |
| `/embed/:slug` | `web/src/pages/EmbedReviewPage.tsx` | Dedicated lightweight iframe widget (`?theme=light|dark`, `?compact=true`) for WordPress/Shopify/external sites with zero SaaS navigation chrome. |

### 2.3 Tier 2 — Company Super-Admin Control Panel Routes (Protected via `AdminRoute`)

| Route | Source File | RBAC & Capabilities |
|---|---|---|
| `/admin` | `web/src/features/admin/AdminOverviewPage.tsx` | Master KPI Command Center (Businesses, Paid/MRR, Daily IG/FB Posts, Replied Reviews, Open Errors, Open Tickets), 5-service live Health Strip, and active kill-switch warnings. |
| `/admin/customers` | `web/src/features/admin/AdminCustomersPage.tsx` | Multi-tenant directory with filters, quota meters, OAuth health badges, and Detail Drawer for Plan Override, Quota Reset, Force Sync/Post, Suspend/Reactivate, Reconnect Alerts, and customer-scoped error/ticket inspection. |
| `/admin/errors` | `web/src/features/admin/AdminErrorMonitorPage.tsx` | Real-time `system_error_logs` & `automation_jobs` stream filtered by Severity/Source/Status, expandable Stack Trace & JSON Payload viewer, **1-Click Retry Job**, **Send Reconnect Alert**, and **Mark Resolved** with notes. |
| `/admin/support` | `web/src/features/admin/AdminSupportDeskPage.tsx` | 3-pane Helpdesk: Filterable ticket queue, customer thread + isolated yellow **Internal Team Notes** + canned replies, and right-side **Live Customer Diagnostics Sidebar**. |
| `/admin/settings` | `web/src/features/admin/AdminSystemSettingsPage.tsx` | `SUPER_ADMIN` write-protected global kill-switches (`Maintenance Mode`, `Global IG/FB Auto-Post`, `Global AI Auto-Reply`), default Gemini model selector, daily AI image limits, and live API ping diagnostics. |

---

## 📱 3. Built Native Android Mobile Application (`app/`)

The Android application in `app/` is **fully built and verified** (`.\gradlew.bat assembleDebug` → `BUILD SUCCESSFUL`), targeting **Android SDK 34** (`minSdk 26`, Kotlin on JVM 17) as the on-ground storefront & manager companion.

### 3.1 Core Native Architecture (`MainActivity.kt` & `AndroidBridge`)
Located at [`app/app/src/main/java/com/reviewflow/app/MainActivity.kt`](app/app/src/main/java/com/reviewflow/app/MainActivity.kt):
- Hosts the unified mobile client (`file:///android_asset/index.html`) inside a hardened WebView with dark status bar icons, Android back-button delegation (`window.handleAndroidBack`), and deep-link interception (`tel:`, `mailto:`, `whatsapp:`, `wa.me`, Google Maps, Yelp, TripAdvisor, Instagram, Facebook).
- Exposes **8 native `@JavascriptInterface` methods** via `window.AndroidBridge`:
  1. `openWhatsApp(message)` — Direct WhatsApp launch with fallback to system share sheet.
  2. `openWhatsAppWithPhone(phone, message)` — Opens an aggrieved customer's direct WhatsApp chat in one tap.
  3. `dialPhone(phoneNumber)` — Launches native Android dialer (`ACTION_DIAL`).
  4. `shareText(title, text)` — Opens native Android share sheet (`ACTION_SEND`).
  5. `copyToClipboard(label, text)` — Main-thread clipboard copy + confirmation Toast.
  6. `showToast(message)` — Main-thread native Toast.
  7. `openExternalUrl(url)` — Safe external browser/app launcher for IG/FB/Maps links.
  8. `getDeviceInfo()` — Returns JSON device telemetry (`manufacturer`, `model`, `androidVersion`, `sdkInt`, `appVersion`, `appVersionCode`, `packageName`, `networkOnline`) attached to Support Tickets & Crash Reports.

### 3.2 Mobile App Features (`app/app/src/main/assets/index.html` & `qr-gen.js`)
- **Real Supabase Auth (JWT + Auto-Refresh):** Email + Password login (`POST /auth/v1/token?grant_type=password`), automatic token refresh, and Sign Out.
- **Full Live Sync & 2-Way Cloud Write-Back:** Syncs `businesses`, `business_staff`, `private_feedbacks`, `synced_reviews`, `social_posts`, `social_autopost_settings`, `support_tickets`, and `support_ticket_messages`; queues offline mutations persistently and flushes automatically upon reconnect.
- **5-Tab Bottom Navigation:**
  1. **Home:** Branch selector, daily metrics, quick Support Center card, and operational shortcuts.
  2. **Inbox:** Real-time 1–3★ Reputation Shield grievances with 1-tap WhatsApp/Phone resolution and cloud status updates.
  3. **Reviews:** Live review feed with 1-tap AI reply approval & cloud write-back.
  4. **Social:** Daily IG/FB Auto-Post toggle, category-tailored AI visual preview, editable caption/hashtags, **Regenerate**, **Approve & Post Now**, and publishing history.
  5. **Standee:** Interactive offline Counter QR rendered by ISO-compliant `qr-gen.js` (with Level-L fallback for long URLs), active floor staff selector (`?staff=:id`), and **Configurable Web App Base URL**.
- **In-App Support Center Modal:** Raises tickets with auto-attached Android device diagnostics and supports live replies with Company Support Team.
- **Automatic Crash Telemetry:** `window.onerror` & `window.onunhandledrejection` write deduplicated errors to `system_error_logs` (`source: 'ANDROID_APP'`).

---

## 🛠️ 4. Technology Stack & Cloud Infrastructure

| Layer | Technologies |
|---|---|
| **Web Frontend (`web/`)** | React 19.0, TypeScript 5.7, Vite 6.2, Tailwind CSS 3.4, React Router DOM 7.2, Lucide React, Zod 3.24, `qrcode.react` |
| **Android App (`app/`)** | Kotlin (JVM 17), Android SDK 34 (`minSdk 26`), AndroidX AppCompat/WebKit, `AndroidBridge`, ISO-compliant `qr-gen.js` |
| **Database & Storage** | Supabase PostgreSQL 15, Row Level Security (RLS), `SECURITY DEFINER` RBAC/RPC functions, Supabase Storage (`business-media` bucket) |
| **Serverless Backend** | 9 Deno Supabase Edge Functions (`supabase/functions/`) |
| **AI & External APIs** | Google Gemini Text & Imagen AI, Google Business Profile API v1 & Performance (Keywords) API, Meta Graph API (Instagram Business & Facebook Pages), Stripe Checkout & HMAC Webhooks, Resend Email, Twilio WhatsApp |
| **Testing & Quality** | Node.js Native Test Runner (`node --test`), 62/62 passing unit & contract tests across 5 test files, strict `tsc --noEmit` (0 errors) |

---

## 🗄️ 5. Database Schema & All 6 SQL Migrations (`supabase/migrations/`)

All migrations run sequentially without conflict on a fresh PostgreSQL instance:

1. **`20260928000001_init.sql`**: Core multi-tenant tables (`profiles`, `businesses`, `business_settings`, `review_questions`, `qr_campaigns`, `review_sessions`, `subscriptions`), `handle_new_user()` trigger, and baseline RLS.
2. **`20260928000002_reviewflow_funnel.sql`**: 7-stage funnel columns on `review_sessions` & `qr_campaigns` and `increment_campaign_metric()` stored procedure.
3. **`20260928000003_google_business_profile.sql`**: Google Business Profile identifiers on `businesses` and `google_oauth_connections` token vault.
4. **`20261006000004_pro_saas_expansion.sql`**: Reconciles owner-scoped `subscriptions` (`uq_subscriptions_owner`) and creates `private_feedbacks`, `business_staff`, `business_review_destinations`, and `synced_reviews`.
5. **`20261010000005_search_keywords.sql`**: Creates `search_keywords` table and composite ranking indexes.
6. **`20261211000006_growth_os_and_admin_panel.sql`**:
   - **RBAC & Security Hardening:** Adds `profiles.role` (`CUSTOMER`, `SUPPORT_AGENT`, `SUPER_ADMIN`) & `is_suspended`; creates `is_company_staff()` & `is_super_admin()`; revokes client self-update on `role`/`is_suspended`; revokes client `SELECT` on `encrypted_access_token`/`encrypted_refresh_token` across `google_oauth_connections` and `social_oauth_connections`; drops client `UPDATE` on `subscriptions`; tightens `private_feedbacks` inserts; replaces open `search_keywords` writes with `record_extracted_keyword()` RPC; adds `review_sessions.staff_id` + `increment_staff_review()` RPC; adds extended `business_settings` & Google Maps Insights columns on `search_keywords`.
   - **9 New Growth OS & Admin Tables + Storage Bucket (`business-media`):**
     - `social_oauth_connections` — Meta Page & IG Business OAuth links (column-revoked tokens).
     - `social_autopost_settings` — Cadence, timezone, visual source, language, brand voice, highlights & hashtags.
     - `business_media_assets` — Real uploaded business photos with usage tracking.
     - `social_posts` — Draft/scheduled/published/failed posts with captions, image URLs, permalinks, error logs & retry count.
     - `system_error_logs` — Centralized error stream across Web, Android, and all Edge Functions.
     - `automation_jobs` — Background automation queue & retry ledger (`DAILY_SOCIAL_POST`, `SYNC_GOOGLE_REVIEWS`, `SYNC_GOOGLE_KEYWORDS`, `AUTO_REPLY_REVIEWS`).
     - `support_tickets` — Multi-tenant customer support ticket metadata & SLA lifecycle.
     - `support_ticket_messages` — Customer replies & staff-only `is_internal_note` notes.
     - `platform_config` — Global kill-switches & AI generation limits.

---

## ⚡ 6. Serverless Edge Functions (`supabase/functions/`)

| Function | Primary Actions |
|---|---|
| `generate-review` | Synthesizes confirmed customer facts into first-person reviews and plain-language rewrites via Gemini. |
| `google-business` | OAuth token exchange, location discovery, `sync-search-keywords`, `sync-reviews` (bad-review safety policy), `post-review-reply`, and `401` expiry logging. |
| `meta-social` | Meta OAuth `exchange-token`, `publish-post` (FB Photos + IG 2-step Container API), and `disconnect`. |
| `social-autopost` | `generate-preview` (Gemini + Imagen/Photo Library) and `run-daily-scheduler` (daily batch publisher). |
| `admin-ops` | RBAC-verified (`SUPER_ADMIN` / `SUPPORT_AGENT`) `retry-job`, `resolve-error`, `override-subscription`, `toggle-suspension`, `force-sync`, and `update-platform-config`. |
| `stripe-checkout` | Creates authenticated Stripe Checkout sessions for Starter ($29), Growth Pro ($79), and Enterprise ($199). |
| `stripe-webhook` | HMAC-SHA256 verified webhook handler syncing Stripe subscription events to `public.subscriptions`. |
| `send-manager-alert` | Instant 1–3★ complaint notifications via Resend Email & Twilio WhatsApp (with logged fallback). |
| `track-analytics` | Records 7-stage funnel counters and `increment_staff_review` RPC attribution. |

---

## 📂 7. Repository Structure

```text
review-assistant/
├── web/                              # React 19 + TypeScript + Vite Web Portal & /admin/* Panel
│   ├── src/
│   │   ├── components/               # Navbar, Footer, ProtectedRoute, AdminRoute, ErrorBoundary, QrCodeCard
│   │   ├── context/                  # AuthContext (RBAC), BusinessContext, NotificationContext
│   │   ├── data/                     # 8 neutral industry question presets
│   │   ├── features/
│   │   │   ├── admin/                # Tier 2 Super-Admin Panel (Layout + 5 admin views)
│   │   │   ├── social/               # Daily IG & FB Auto-Post Hub
│   │   │   ├── support/              # Customer Support Center
│   │   │   ├── seo/                  # Google Maps Search Keywords & SERP Simulator
│   │   │   ├── reviews-manager/      # Live Reviews Sync & Bad-Review De-Escalation
│   │   │   ├── private-feedback/     # 1-3★ Reputation Shield Inbox
│   │   │   ├── billing/              # 4-Tier Pricing ($0/$29/$79/$199) & Stripe Checkout
│   │   │   ├── destinations/         # Multi-Platform Review Destinations
│   │   │   ├── omnichannel/          # WhatsApp, SMS, Email & CSV Invites
│   │   │   ├── staff/                # Staff Attribution & Leaderboard
│   │   │   ├── widgets/              # Embeddable Social Proof Widgets
│   │   │   └── qr-studio/            # Printable PDF Standee Studio
│   │   ├── lib/                      # supabase, gemini, googleBusiness, seoKeywords, socialAutopost, adminStore, errorReporter, validation
│   │   ├── pages/                    # Dashboard, Onboarding, CustomerReviewPage, EmbedReviewPage, Analytics, Settings, etc.
│   │   └── types/                    # Complete TypeScript domain models
│   ├── tests/                        # 5 automated test suites (62/62 passing)
│   └── .env.example                  # Documented public VITE_* vars & server-side secrets
├── app/                              # Built Native Android Mobile App (Kotlin + SDK 34)
│   ├── app/src/main/java/com/reviewflow/app/MainActivity.kt
│   ├── app/src/main/assets/          # index.html (5-tab app), qr-gen.js, bundled images
│   └── stitch_screens/               # Design reference screens
├── supabase/
│   ├── migrations/                   # 6 sequential PostgreSQL + RLS migrations (000001–000006)
│   └── functions/                    # 9 production Deno Edge Functions
├── PROJECT_DOCUMENTATION.md          # This technical architecture & platform reference
└── README.md                         # Master product, setup & architecture guide
```

---

## ✅ 8. Verification & Production Readiness Status

- ✅ **Database & Backend:** All 6 sequential SQL migrations (with RBAC, token column revokes, and 9 Growth OS/Admin tables) and all 9 Supabase Edge Functions implemented.
- ✅ **Web Portal & Super-Admin Panel (`web/`):** All Tier 1 customer pages, lightweight `/embed/:slug`, and isolated lazy-loaded Tier 2 `/admin/*` views compile with **0 TypeScript errors** (`npx tsc --noEmit`) and clean Vite production chunking (`npm run build`).
- ✅ **Automated Tests:** **62/62 passing** (`32 suites`, `0 failures`) across `google-business.test.ts`, `growth-os.test.ts`, `saas-features.test.ts`, `seo-autoreply.test.ts`, and `validation.test.ts`.
- ✅ **Android Mobile App (`app/`):** Native Kotlin `MainActivity.kt` (`AndroidBridge`), 5-tab `index.html` (real Supabase JWT auth, 2-way sync, Social Auto-Post, In-App Support, crash telemetry), and `qr-gen.js` built cleanly via `app\gradlew.bat assembleDebug`.
