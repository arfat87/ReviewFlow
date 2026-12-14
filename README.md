# ReviewFlow Growth OS 🌟 — 2-Tier AI Reputation, Daily Social Auto-Post & SaaS Operations Platform

> **“Turn real experiences into genuine reviews, automate daily Instagram & Facebook marketing, dominate Google Maps search keywords, and run your entire SaaS operation from one unified platform.”**
>
> **ReviewFlow Growth OS** is a complete **2-Tier Multi-Tenant SaaS Platform** combining a **Customer Ecosystem** (Business Web Portal + Native Android Operations App + Login-Free Public Funnel & Embeds) with an internal **Company Super-Admin Control Panel** (RBAC, Live Error Monitor, 1-Click Job Retry, Customer Overrides & Support Team Helpdesk).

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Android](https://img.shields.io/badge/Android-SDK%2034-3DDC84?logo=android&logoColor=white)](https://developer.android.com/)
[![Kotlin](https://img.shields.io/badge/Kotlin-1.9%20%2F%20JVM%2017-7F52FF?logo=kotlin&logoColor=white)](https://kotlinlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20RLS-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Business Profile](https://img.shields.io/badge/Google%20Business%20Profile-API%20v1-4285F4?logo=google&logoColor=white)](https://developers.google.com/my-business)
[![Meta Graph API](https://img.shields.io/badge/Meta%20Graph%20API-IG%20%26%20FB%20Auto--Post-0668E1?logo=meta&logoColor=white)](https://developers.facebook.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Text%20%26%20Imagen%20AI-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Stripe](https://img.shields.io/badge/Stripe-Checkout%20%26%20Webhooks-635BFF?logo=stripe&logoColor=white)](https://stripe.com/)
[![Security](https://img.shields.io/badge/Security-Column--Revoked%20Tokens%20%26%20RBAC-brightgreen)](supabase/migrations/20261211000006_growth_os_and_admin_panel.sql)
[![Tests](https://img.shields.io/badge/Tests-62%2F62%20Passing-success)](web/tests/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📑 Table of Contents

1. [📖 Product Vision & 2-Tier SaaS Architecture](#-product-vision--2-tier-saas-architecture)
2. [🏢 Tier 1: Customer Ecosystem (Web Portal, Android App & Public Funnel)](#-tier-1-customer-ecosystem-web-portal-android-app--public-funnel)
   - [Customer Web Portal (`web/`)](#customer-web-portal-web)
   - [Android Mobile Operations App (`app/`) & `AndroidBridge`](#android-mobile-operations-app-app--androidbridge)
   - [Public Customer Funnel (`/review/:slug`) & Lightweight Website Embed (`/embed/:slug`)](#public-customer-funnel-reviewslug--lightweight-website-embed-embedslug)
3. [🛡️ Tier 2: Company Super-Admin Control Panel (`/admin/*`) & RBAC](#️-tier-2-company-super-admin-control-panel-admin--rbac)
4. [📸 Daily AI Instagram & Facebook Auto-Posting Engine](#-daily-ai-instagram--facebook-auto-posting-engine)
5. [📈 Google Maps Search Keywords Insights, Live Review Sync & Bad-Review De-Escalation](#-google-maps-search-keywords-insights-live-review-sync--bad-review-de-escalation)
6. [🎧 Built-In Customer Support System (`/support` ↔ `/admin/support`)](#-built-in-customer-support-system-support--adminsupport)
7. [🏛️ Complete Customer Feature Matrix (12 Growth OS Modules)](#️-complete-customer-feature-matrix-12-growth-os-modules)
8. [💳 4-Tier SaaS Pricing, Quotas & Stripe Billing](#-4-tier-saas-pricing-quotas--stripe-billing)
9. [🛡️ Security Hardening & Zero-Leakage Architecture](#️-security-hardening--zero-leakage-architecture)
10. [🗄️ Database Schema: All 6 SQL Migrations & RLS](#️-database-schema-all-6-sql-migrations--rls)
11. [⚡ Supabase Edge Functions (All 9 Serverless Functions)](#-supabase-edge-functions-all-9-serverless-functions)
12. [🗂️ Detailed Repository Directory Structure](#️-detailed-repository-directory-structure)
13. [🚀 Quickstart, Environment Setup & Android Build](#-quickstart-environment-setup--android-build)
14. [🧪 Automated Test Suite (62/62 Passing) & Production Build](#-automated-test-suite-6262-passing--production-build)
15. [❓ Frequently Asked Questions (FAQ)](#-frequently-asked-questions-faq)
16. [📄 License](#-license)

---

## 📖 Product Vision & 2-Tier SaaS Architecture

Physical and multi-location businesses (restaurants, salons, hotels, clinics, gyms, retail shops, and automotive centers) face three compounding growth bottlenecks:
1. **The Positive Review Desert**: Over 90% of happy customers walk out without writing a review due to blank-screen paralysis.
2. **The 1-Star Blindside**: Frustrated guests post permanent 1★ Google reviews when they lack an instant private line to management—and defensive owner replies make matters worse.
3. **Inconsistent Local Social Marketing**: Busy owners rarely post daily visuals to Instagram & Facebook or optimize their Google Maps listings for what local buyers actually search.

**ReviewFlow Growth OS** solves all three inside a **2-Tier SaaS Platform**:

```mermaid
flowchart TB
    subgraph TIER1["TIER 1: CUSTOMER ECOSYSTEM (Paying Business Owners & Guests)"]
        ANDROID["Android Mobile App (app/)<br/>5 Tabs: Home • Inbox • Reviews • Social • Standee<br/>Supabase JWT Auth • 2-Way Sync • Support Modal"]
        BIZWEB["Customer Web Portal (web/)<br/>Dashboard • Social Auto-Post • SEO Keywords<br/>Live Reviews • Standee Studio • Billing • Support"]
        FUNNEL["Public Customer Funnel & Embed<br/>/review/:slug & /embed/:slug<br/>(Zero-Login Mobile Web + ?staff Attribution)"]
    end

    subgraph TIER2["TIER 2: COMPANY SUPER-ADMIN CONTROL PANEL (web/ /admin/*)"]
        ADMIN_DASH["/admin — Master KPI & Health Command Center"]
        ADMIN_CUST["/admin/customers — Multi-Tenant Directory & Overrides"]
        ADMIN_ERR["/admin/errors — Live Error Monitor & 1-Click Job Retry"]
        ADMIN_SUPP["/admin/support — Support Team 3-Pane Helpdesk"]
        ADMIN_SET["/admin/settings — Global Kill-Switches & AI Config"]
    end

    subgraph CLOUD["SHARED BACKEND (Supabase PostgreSQL + 9 Edge Functions + Storage)"]
        DB[("PostgreSQL + Strict RLS<br/>6 Sequential Migrations<br/>Storage: business-media")]
        EF_AI["generate-review & social-autopost<br/>(Gemini Text + Imagen AI)"]
        EF_META["meta-social<br/>(Meta OAuth + IG/FB Publisher)"]
        EF_GBP["google-business<br/>(Maps Keywords + Live Reviews + Replies)"]
        EF_BILL["stripe-checkout & stripe-webhook<br/>(HMAC-SHA256 Verified Billing)"]
        EF_OPS["admin-ops, send-manager-alert & track-analytics"]
    end

    subgraph EXT["EXTERNAL PLATFORMS"]
        META["Instagram Graph API<br/>& Facebook Pages API"]
        GOOGLE["Google Business Profile API<br/>& Performance (Keywords) API"]
        GEMINI["Google Gemini & Imagen AI"]
        STRIPE["Stripe Payments"]
        ALERTS["Resend Email & Twilio WhatsApp"]
    end

    ANDROID <--> DB
    BIZWEB <--> DB
    FUNNEL --> DB
    TIER2 <--> DB

    BIZWEB --> EF_AI
    BIZWEB --> EF_META
    BIZWEB --> EF_GBP
    BIZWEB --> EF_BILL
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

## 🏢 Tier 1: Customer Ecosystem (Web Portal, Android App & Public Funnel)

### Customer Web Portal (`web/`)
Built with **React 19, TypeScript 5.7, Vite 6.2, and Tailwind CSS 3.4**, the business portal serves as the central marketing, reputation, and multi-location command center. Every route is lazy-loaded via `React.lazy` for fast initial paint and clean chunk isolation.

| Dimension | Customer Web Portal (`web/`) | Android Mobile App (`app/`) |
|:---|:---|:---|
| **Primary Audience** | Business Owners, General Managers, Marketing Teams | Floor Managers, Front-Desk Hosts, Cashiers, Waitstaff |
| **Primary Context** | Desktop / Tablet / Web Browser | Counter Standee Tablet & Manager Smartphone |
| **Core Workflows** | • Multi-location onboarding & Google OAuth<br>• Daily IG/FB Auto-Post studio & Photo Library<br>• Google Maps Search Keywords & SERP simulator<br>• Live Reviews sync & Bad-Review policy controls<br>• Printable Standee Studio (A5, Acrylic, Window, Bill)<br>• 4-tier Stripe Billing, Staff Leaderboard & Support Desk<br>• Hosts public `/review/:slug` & `/embed/:slug` | • Real Supabase Auth Email+Password sign-in (JWT + auto-refresh)<br>• 5-tab navigation: **Home, Inbox, Reviews, Social, Standee**<br>• Live ISO-compliant Counter QR (`?staff=:id`) with configurable web domain<br>• Instant 1–3★ Shield triage with 1-tap native WhatsApp/Phone dialer<br>• Approve/publish today's IG/FB AI post & Google review replies<br>• In-App Support Center modal + automatic crash reporting (`ANDROID_APP`) |
| **Tech Stack** | React 19, TypeScript 5.7, Vite 6.2, Tailwind CSS 3.4, Zod | Android SDK 34 (minSdk 26), Kotlin (JVM 17), `AndroidBridge`, `qr-gen.js` |

---

### Android Mobile Operations App (`app/`) & `AndroidBridge`

The native Android client (`app/app/src/main/java/com/reviewflow/app/MainActivity.kt` + `app/app/src/main/assets/index.html` + `qr-gen.js`) is a fully functional storefront companion:

- **Real Supabase Auth & 2-Way Cloud Sync**: Managers sign in with Email + Password (`POST /auth/v1/token?grant_type=password`), storing JWT `access_token` + automatic `refresh_token` rotation. Syncs `businesses`, `business_staff`, `private_feedbacks`, `synced_reviews`, `social_posts`, `social_autopost_settings`, `support_tickets`, and `support_ticket_messages` with a **persistent offline write queue** that auto-flushes on reconnect.
- **5-Tab Bottom Navigation**:
  1. **Home**: Branch switcher, live KPI metrics, quick Support Center card, and recent activity.
  2. **Inbox**: Real-time 1–3★ Reputation Shield complaints (`UNRESOLVED` → `CONTACTED` → `RESOLVED`) with 1-tap native WhatsApp & Phone call triggers.
  3. **Reviews**: Live Google/multi-platform reviews with 1-tap AI reply approval & cloud write-back.
  4. **Social**: Daily Instagram & Facebook Auto-Post toggle, category-tailored AI visual preview, editable caption/hashtags, **Regenerate**, **Approve & Post Now**, and publishing history.
  5. **Standee**: Interactive counter QR display generated offline via ISO-compliant `qr-gen.js` (with Level-L fallback for long URLs), active floor staff selector (`?staff=:id`), and **Configurable Web App Base URL** (replacing any hardcoded domain).
- **In-App Support Center Modal**: Accessible from the top-bar `support_agent` icon or Home card; lets staff file support tickets (category, priority, subject, message) with an **auto-attached Android diagnostics snapshot** and reply to Company Support Team threads.
- **Automatic Crash & Error Telemetry**: Global `window.onerror` and `window.onunhandledrejection` handlers report deduplicated errors directly to `system_error_logs` (`source: 'ANDROID_APP'`) with device metadata so the Company Admin Panel sees mobile issues immediately.
- **Native `AndroidBridge` (`MainActivity.kt`)**:
  - `openWhatsApp(message)` & `openWhatsAppWithPhone(phone, message)` — Launches native WhatsApp directly into the customer's chat thread.
  - `dialPhone(phoneNumber)` — Launches the Android native dialer (`ACTION_DIAL`).
  - `shareText(title, text)` — Invokes the Android system share sheet (`ACTION_SEND`).
  - `copyToClipboard(label, text)` & `showToast(message)` — Main-thread marshalled clipboard & toast notifications.
  - `openExternalUrl(url)` — Routes Instagram, Facebook, Google Maps, Yelp, and TripAdvisor links safely to external browsers/apps.
  - `getDeviceInfo()` — Returns structured JSON diagnostics (manufacturer, model, Android version, SDK level, app version, online status) for Support Tickets & Error Logs.

---

### Public Customer Funnel (`/review/:slug`) & Lightweight Website Embed (`/embed/:slug`)

1. **Login-Free Mobile Review Funnel** (`/review/:slug`, `/r/:slug`, plus optional `/:campaign` & `?staff=:id`):
   - **Zero Auth / Zero Owner Chrome**: Unauthenticated visitors never see owner navigation or `"Exit to Owner Dashboard"` links.
   - **7-Stage Tracked Journey**: `SCAN` → `ANSWER` → `CONFIRM_FACTS` → `WRITE` (AI Draft) → `EDIT` (5 plain-language rewrite pills) → `COPY` → `INSTANT AUTO-REPLY + PUBLIC POST`.
   - **Unauthenticated Instant Auto-Reply & Keyword Harvesting**: Fetches `business_review_destinations` and `business_settings` publicly, generates an instant personalized management thank-you card without requiring owner login, and records extracted dish/service keywords via the atomic `record_extracted_keyword` RPC.
   - **Staff Attribution**: Parses `?staff=ID`, records `review_sessions.staff_id`, and calls `increment_staff_review` via `track-analytics`.
   - **UUID-Safe Reputation Shield**: Intercepts 1★–3★ experiences ethically (always keeping an open public link for Google policy compliance), validates campaign UUIDs safely, writes to `private_feedbacks`, and triggers `send-manager-alert` (Resend Email / Twilio WhatsApp).
2. **Dedicated Lightweight Website Embed** (`/embed/:slug` — `EmbedReviewPage.tsx`):
   - Ultra-clean iframe-ready review widget supporting `?theme=light|dark` and `?compact=true` with zero SaaS navigation chrome, generated directly from `/widgets` (`EmbedWidgetPage.tsx`) for WordPress, Shopify, Webflow, or custom HTML sites.

---

## 🛡️ Tier 2: Company Super-Admin Control Panel (`/admin/*`) & RBAC

Protected by strict Role-Based Access Control (`CUSTOMER`, `SUPPORT_AGENT`, `SUPER_ADMIN`) and completely code-split from customer chunks, the **Company Operations Console** gives your internal team full visibility and operational control across every tenant:

| Route | Component | Capabilities |
|:---|:---|:---|
| **`/admin`** | `AdminOverviewPage.tsx` | Master KPI Command Center: Total Businesses, Active Paying Customers & MRR, Today's IG/FB Auto-Posts Published vs Failed, Google Reviews Replied, Unresolved/Critical System Errors, Open/Urgent Support Tickets, 5-service live Health Strip with latency ping, and active kill-switch warning banners. |
| **`/admin/customers`** | `AdminCustomersPage.tsx` | Multi-Tenant Customer & Business Directory: Search & filter by plan, category, or health/suspension state; view monthly quota usage meters and Google/IG/FB OAuth health badges; open Customer Detail Drawer to **Override Plan Tier**, **Reset Monthly Quota**, **Force Trigger Google Sync or Today's Social Post**, **Send Reconnect Alert**, **Suspend/Reactivate**, and inspect customer-scoped error logs & tickets. |
| **`/admin/errors`** | `AdminErrorMonitorPage.tsx` | Live System Error & Automation Jobs Console: Real-time stream of `system_error_logs` & `automation_jobs` across `WEB_FRONTEND`, `ANDROID_APP`, `EDGE_GENERATE_REVIEW`, `EDGE_GOOGLE_SYNC`, `EDGE_SOCIAL_AUTOPOST`, `EDGE_META_OAUTH`, and `EDGE_STRIPE`. Includes expandable Stack Trace & JSON Context viewer, **1-Click Retry Failed Job**, **Send Reconnect Alert**, and **Mark Resolved with Fix Note**. |
| **`/admin/support`** | `AdminSupportDeskPage.tsx` | 3-Pane Company Support Team Helpdesk: Filterable ticket queue (left), live customer thread + yellow **Internal Team Notes** toggle & canned replies (center), and **Live Customer Diagnostics Sidebar** (right — showing plan, OAuth token status, linked error logs, and attached diagnostics snapshot). |
| **`/admin/settings`** | `AdminSystemSettingsPage.tsx` | Global Platform Control (`SUPER_ADMIN` write-protected): Kill-switches for **Maintenance Mode**, **Global Daily IG/FB Auto-Post**, and **Global AI Auto-Reply**; default Gemini model selector; max daily AI images per business; and 5-service API health ping triggers. |

- **RBAC Enforcement**:
  - Frontend guarded by `AdminRoute.tsx` (`canAccessAdminPanel` / `canManageSystemSettings` in `adminStore.ts`) + `AuthContext.tsx` loading `profiles.role` from Supabase (with a dev-only role switcher for local testing).
  - Database guarded by `SECURITY DEFINER` helpers `public.is_company_staff()` and `public.is_super_admin()`, plus column-level `REVOKE UPDATE (role, is_suspended)` so customers can never self-elevate.
  - Edge Function `admin-ops` verifies caller JWT and role server-side before executing any privileged cross-tenant operation.
- **Automatic Frontend Error Capture**: `web/src/lib/errorReporter.ts` hooks into `ErrorBoundary.tsx` and global `window` error/rejection listeners to stream frontend crashes to `system_error_logs`.

---

## 📸 Daily AI Instagram & Facebook Auto-Posting Engine

Built for hands-free daily local marketing across **8 business categories** (`RESTAURANT`, `SALON`, `HOTEL`, `HEALTHCARE`, `RETAIL`, `GYM`, `SERVICES`, `AUTOMOTIVE`):

- **Customer Hub (`/social-autopost` — `SocialAutoPostPage.tsx`)**:
  - **Instagram Business & Facebook Page OAuth Cards**: Connect via Meta Graph OAuth, view Page/IG handles, token expiry health badges, and disconnect cleanly.
  - **Daily Schedule & Brand Settings**: Toggle auto-post ON/OFF; choose cadence (`DAILY`, `ALTERNATE_DAYS`, `WEEKDAYS`), preferred posting time & timezone; pick visual source (**AI Generated** via Gemini/Imagen, **Business Photo Library** from uploaded real dish/shop photos, or **Mixed**); select caption language (`en`, `hi`, `hinglish`); configure signature menu/service highlights and custom hashtags.
  - **AI Post Studio**: 1-click **"Generate Today's Post"** produces category-tailored imagery + localized caption + local SEO hashtags with realistic **Instagram & Facebook feed mockups**, inline caption/hashtag editing, **Schedule for Today**, and **Publish Now**.
  - **Business Photo Library**: Upload real business photos to Supabase Storage (`business-media` bucket) or add image URLs, tracked in `business_media_assets` with least-used rotation (`usage_count`).
  - **Publishing Queue & History**: Track `DRAFT`, `SCHEDULED`, `PUBLISHING`, `PUBLISHED` (with live IG/FB permalinks), and `FAILED` posts with **1-Click Retry**.
- **Serverless Automation (`meta-social` & `social-autopost` Edge Functions)**:
  - `meta-social`: Handles `exchange-token` (60-day long-lived Page Access Token + linked IG Business Account discovery), `publish-post` (Facebook `/{page-id}/photos` + Instagram 2-step Container API `/{ig-user-id}/media` → `/{ig-user-id}/media_publish`), and `disconnect`.
  - `social-autopost`: Handles `generate-preview` (Gemini text + Imagen/library selection) and `run-daily-scheduler` (callable by `pg_cron` with `CRON_SECRET` or Admin 1-click trigger). Every API failure automatically logs to `system_error_logs` for `/admin/errors`.

---

## 📈 Google Maps Search Keywords Insights, Live Review Sync & Bad-Review De-Escalation

ReviewFlow upgrades Google Business Profile integration into a closed-loop local SEO & reputation engine:

1. **Google Maps Search Keywords Insights (`/seo-keywords` + `google-business` `sync-search-keywords`)**:
   - Pulls real monthly search queries customers type on Google Maps via Google Business Profile Performance API (`searchkeywords/impressions/monthly`).
   - Displays **Monthly Search Impressions**, **Trend Delta**, **`Google Maps Verified`** badges, and a dedicated `Maps Verified` KPI/filter tab alongside auto-extracted review keywords and a live Google Local 3-Pack SERP simulator.
2. **Live Google Reviews Sync & Direct Reply Publishing (`/live-reviews` + `google-business` `sync-reviews` & `post-review-reply`)**:
   - Syncs live reviews into `synced_reviews`, computes sentiment (`positive` / `neutral` / `critical`), and publishes approved/auto-pilot replies back to Google Maps (`PUT .../reviews/{reviewId}/reply`).
3. **Smart Bad-Review De-Escalation Engine (`web/src/lib/seoKeywords.ts`)**:
   - **Bad-Review Policy Selector** in `/live-reviews`: Choose between **`Auto 4–5★ + Approve 1–3★`** (recommended safety default: instant auto-reply on happy reviews, empathetic AI draft held for owner approval on 1–3★ reviews) or **`Full Auto 1–5★`**.
   - **Complaint Topic Detection (`detectComplaintTopic`)**: Identifies specific issues (wait time, food temperature, pricing, staff attitude, hygiene, booking delay).
   - **Zero Robotic Keyword Stuffing on 1–3★ Reviews**: Crafts calm, non-defensive empathetic apologies acknowledging the exact issue with the manager's direct recovery phone/email/WhatsApp—**strictly suppressing promotional SEO keywords** on critical replies while prioritizing top `GOOGLE_MAPS_INSIGHTS` keywords on 4–5★ replies.

---

## 🎧 Built-In Customer Support System (`/support` ↔ `/admin/support`)

- **Customer Web Portal (`/support` — `CustomerSupportPage.tsx`) & Android Mobile App (Support Center Modal)**:
  - Business owners and store managers raise tickets across 7 categories (`GOOGLE_MAPS`, `SOCIAL_AUTOPOST`, `BILLING`, `QR_STANDEE`, `MOBILE_APP`, `BUG_REPORT`, `OTHER`) with priority levels (`LOW`, `MEDIUM`, `HIGH`, `URGENT`).
  - Automatically attaches a **System Diagnostics Snapshot** (business ID, browser/Android device info, active route, recent errors).
  - Split-pane live ticket tracker (`OPEN`, `IN_PROGRESS`, `WAITING_ON_CUSTOMER`, `RESOLVED`, `CLOSED`) with two-way messaging.
- **Company Support Desk (`/admin/support` — `AdminSupportDeskPage.tsx`)**:
  - Agents see incoming tickets alongside live tenant diagnostics, add **Internal Team Notes** (`is_internal_note = true`, strictly hidden from customers by RLS), assign agents, apply canned resolution templates, and resolve tickets in real time.

---

## 🏛️ Complete Customer Feature Matrix (12 Growth OS Modules)

| # | Module | Route | Key Capabilities |
|:---|:---|:---|:---|
| **1** | **Daily Social Auto-Post** | `/social-autopost` | IG Business & FB Page OAuth, daily AI visual + caption studio, Photo Library, publishing queue & retry. |
| **2** | **Search Keywords & Maps SEO** | `/seo-keywords` | Google Maps Search Keywords sync, monthly impressions, auto-extracted dish/service bank, Local 3-Pack SERP simulator. |
| **3** | **Live Reviews & De-Escalation** | `/live-reviews` | Live Google review sync, Bad-Review Policy toggle, empathetic 1–3★ de-escalation, 4–5★ SEO auto-replies. |
| **4** | **Reputation Shield Inbox** | `/inbox` | Intercepts 1–3★ grievances (`UNRESOLVED` → `CONTACTED` → `RESOLVED`), instant email/WhatsApp manager alerts, 1-tap resolution. |
| **5** | **Customer Support Center** | `/support` | Built-in ticketing & live chat with Company Support Team + auto-attached diagnostics. |
| **6** | **Multi-Platform Destinations** | `/destinations` | Routes happy customers to Google, TripAdvisor, Yelp, Facebook, Trustpilot, and Zomato. |
| **7** | **Printable Standee Studio** | `/qr-studio` | Live SVG QR generator + print-ready PDF designer (A5 Table Tent, Acrylic Stand, Window Decal, Bill Slip). |
| **8** | **Omnichannel Invites** | `/invites` | 1-click WhatsApp, SMS, Email mailto invites, and CSV bulk campaign templates. |
| **9** | **Staff Attribution & Gamification** | `/staff` | Per-staff QR codes (`?staff=ID`), `increment_staff_review` RPC tracking, Gold/Silver/Bronze leaderboard. |
| **10** | **Website Embed Widgets** | `/widgets` | Copyable floating badge, review modal, banner CTA, and lightweight `/embed/:slug` iframe snippets. |
| **11** | **4-Tier SaaS Billing** | `/billing` | Free, Starter, Growth Pro, Enterprise plans, monthly quota meters, and live Stripe Checkout/Webhooks. |
| **12** | **Funnel Analytics & Onboarding** | `/analytics`, `/onboarding` | 7-stage conversion telemetry (`SCAN` → `GOOGLE`), Google Business Profile OAuth discovery wizard, custom Question Builder (`/questions`). |

---

## 💳 4-Tier SaaS Pricing, Quotas & Stripe Billing

Aligned across `BillingPage.tsx`, `BusinessContext.tsx`, `subscriptions` table, and `stripe-checkout` / `stripe-webhook` Edge Functions:

| Plan Tier | Price | Monthly AI Reviews | QR Standees & Staff | Daily IG/FB Auto-Post | Key Highlights |
|:---|:---|:---|:---|:---|:---|
| **Free** | **$0/mo** | 30 / mo | 1 Standee • 1 Staff | Manual Preview Only | Google Review Funnel, standard analytics, In-App Support Ticketing |
| **Starter** | **$29/mo** | 200 / mo | 5 Standees • 5 Staff | Daily IG & FB Auto-Post (30/mo) | Private Reputation Shield, Printable PDF Standee Studio, Multi-Platform Links |
| **Growth Pro** ⭐ | **$79/mo** | 1,000 / mo | Unlimited QR • 25 Staff | Daily AI Imagen + Photo Library | Google Maps Search Keyword Insights Sync, Bad-Review De-Escalation, Embed Widgets, WhatsApp/SMS Invites |
| **Enterprise** | **$199/mo** | Unlimited | Unlimited Locations & Staff | Multi-Branch Auto-Pilot + Priority AI | White-Label Standee & Embeds, Priority Support SLA & Diagnostics, Custom POS/API Access |

- **Server-Side Billing Integrity**: Clients cannot mutate `subscriptions` directly (client `UPDATE` policy was removed in migration `000006`). Upgrades flow through `stripe-checkout` → Stripe Hosted Checkout → HMAC-SHA256 verified `stripe-webhook` (or `SUPER_ADMIN` override via `admin-ops`).

---

## 🛡️ Security Hardening & Zero-Leakage Architecture

| Security Domain | Implementation Details | Verification |
|:---|:---|:---|
| **OAuth Token Isolation** | `encrypted_access_token` & `encrypted_refresh_token` on both `google_oauth_connections` and `social_oauth_connections` have `REVOKE SELECT` from `anon` and `authenticated`; only `service_role` Edge Functions read tokens. | Migration `000006` & `growth-os.test.ts` |
| **RBAC & Anti-Escalation** | `profiles.role` (`CUSTOMER`, `SUPPORT_AGENT`, `SUPER_ADMIN`) & `is_suspended` have `REVOKE UPDATE` from authenticated users; `SECURITY DEFINER` helpers (`is_company_staff()`, `is_super_admin()`) prevent RLS recursion. | Migration `000006` & `growth-os.test.ts` |
| **Server-Side Secrets Only** | `GEMINI_API_KEY`, `GOOGLE_CLIENT_SECRET`, `META_APP_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`, `TWILIO_AUTH_TOKEN`, and `CRON_SECRET` live strictly in Supabase Secrets—never in Vite client bundles. | `web/.env.example` |
| **Billing Tamper Protection** | Client-writable `UPDATE` policy dropped on `subscriptions`; Stripe webhooks verify HMAC-SHA256 signatures before mutating plans. | `stripe-webhook/index.ts` |
| **Public RPC Hardening** | Replaced open public `UPDATE` on `search_keywords` with atomic `record_extracted_keyword()` RPC; hardened `private_feedbacks` inserts and UUID validation on public funnel payloads. | Migration `000006` & `validation.test.ts` |
| **Prompt Injection & URL Guards** | Strips HTML tags, redacts prompt-injection patterns, caps customer inputs at 500 chars, and enforces HTTPS + whitelisted review domains. | `validation.test.ts` |

---

## 🗄️ Database Schema: All 6 SQL Migrations & RLS

Located in `supabase/migrations/` and designed to run cleanly in sequence on a fresh PostgreSQL database:

| # | Migration File | Contents & Purpose |
|:---|:---|:---|
| **1** | `20260928000001_init.sql` | Core multi-tenant foundation: `profiles` (auto-created via `on_auth_user_created` trigger), `businesses`, `business_settings`, `review_questions`, `qr_campaigns`, `review_sessions`, `subscriptions`, and base RLS policies. |
| **2** | `20260928000002_reviewflow_funnel.sql` | 7-stage funnel telemetry columns on `review_sessions` & `qr_campaigns` (`facts_confirmed`, `draft_generated_at`, `copied_at`, `google_clicked_at`, `regeneration_count`) + `increment_campaign_metric` stored procedure. |
| **3** | `20260928000003_google_business_profile.sql` | Google Business Profile linking fields on `businesses` (`google_place_id`, `google_location_id`, `google_account_id`) and secure `google_oauth_connections` vault. |
| **4** | `20261006000004_pro_saas_expansion.sql` | Safely reconciles owner-scoped `subscriptions` (`uq_subscriptions_owner`) and adds `private_feedbacks`, `business_staff`, `business_review_destinations`, and `synced_reviews` with full RLS. |
| **5** | `20261010000005_search_keywords.sql` | Adds `search_keywords` table (`keyword`, `source`, `occurrences`, `is_target_ranking`, `last_seen_at`) and composite business/keyword indexes. |
| **6** | `20261211000006_growth_os_and_admin_panel.sql` | **Growth OS & Super-Admin Master Migration**: Adds RBAC (`profiles.role`, `is_suspended`, `is_company_staff()`, `is_super_admin()`), column-level token revokes, tightened RLS & `record_extracted_keyword` / `increment_staff_review` RPCs, extended `business_settings` & `search_keywords` (Google Maps Insights columns), `review_sessions.staff_id`, Supabase Storage bucket `business-media`, and **9 new tables**: `social_oauth_connections`, `social_autopost_settings`, `business_media_assets`, `social_posts`, `system_error_logs`, `automation_jobs`, `support_tickets`, `support_ticket_messages`, and `platform_config`. |

---

## ⚡ Supabase Edge Functions (All 9 Serverless Functions)

Located in `supabase/functions/`, every function includes strict CORS handling, JWT/RBAC or secret verification, zero secret leakage, and automatic failure logging to `system_error_logs`:

| Edge Function | File | Responsibilities |
|:---|:---|:---|
| **`generate-review`** | `supabase/functions/generate-review/index.ts` | Gemini-powered customer review draft synthesis and plain-language rewrites using strictly confirmed experience facts. |
| **`google-business`** | `supabase/functions/google-business/index.ts` | Google OAuth token exchange, location discovery, `sync-search-keywords` (Google Maps Performance API), `sync-reviews` (with bad-review safety policy), `post-review-reply`, and `401 TOKEN_EXPIRED` error reporting. |
| **`meta-social`** | `supabase/functions/meta-social/index.ts` | Meta OAuth `exchange-token` (60-day Page token + IG Business Account discovery), `publish-post` (Facebook Photos API + Instagram 2-step Container API), and `disconnect`. |
| **`social-autopost`** | `supabase/functions/social-autopost/index.ts` | `generate-preview` (Gemini caption/hashtags/image prompt + Imagen or least-used Business Photo Library asset) and `run-daily-scheduler` (batch daily auto-posting via `pg_cron` or Admin trigger). |
| **`admin-ops`** | `supabase/functions/admin-ops/index.ts` | RBAC-verified (`SUPER_ADMIN` / `SUPPORT_AGENT`) cross-tenant operations: `retry-job`, `resolve-error`, `override-subscription`, `toggle-suspension`, `force-sync`, and `update-platform-config`. |
| **`stripe-checkout`** | `supabase/functions/stripe-checkout/index.ts` | Creates authenticated Stripe Checkout sessions mapped to `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, and `STRIPE_PRICE_ENTERPRISE`. |
| **`stripe-webhook`** | `supabase/functions/stripe-webhook/index.ts` | HMAC-SHA256 signature-verified Stripe webhook updating `public.subscriptions` status, tier, and monthly review limits. |
| **`send-manager-alert`** | `supabase/functions/send-manager-alert/index.ts` | Dispatches instant 1–3★ complaint alerts via **Resend Email** and **Twilio WhatsApp** (with graceful logged fallback when credentials are omitted). |
| **`track-analytics`** | `supabase/functions/track-analytics/index.ts` | Records 7-stage public review funnel metrics (`increment_campaign_metric`) and server-side staff attribution (`increment_staff_review` when `staffId` is present). |

---

## 🗂️ Detailed Repository Directory Structure

```text
review-assistant/
├── web/                                             # Customer Web Portal + Company Super-Admin Panel (React 19 + TS + Vite)
│   ├── index.html                                   # Root HTML entry
│   ├── package.json                                 # Scripts (dev, build, preview, test) & dependencies
│   ├── .env.example                                 # Public VITE_* vars + documented Supabase Edge Function secrets
│   ├── vite.config.ts                               # Vite build & manual chunk splitting
│   ├── tsconfig.json                                # Strict TypeScript 5.7 config
│   ├── tailwind.config.js                           # Tailwind CSS 3.4 theme tokens
│   ├── src/
│   │   ├── main.tsx                                 # React DOM entry point
│   │   ├── App.tsx                                  # Lazy-loaded Customer, Public Funnel, Embed & /admin/* routes
│   │   ├── index.css                                # Global styles & typography
│   │   ├── types/
│   │   │   └── index.ts                             # Shared Growth OS, Social, Admin, Support & Review types
│   │   ├── context/
│   │   │   ├── AuthContext.tsx                      # Supabase Auth, profiles.role RBAC & dev role switcher
│   │   │   ├── BusinessContext.tsx                  # Multi-location business, subscriptions, SEO, reviews & shield state
│   │   │   └── NotificationContext.tsx              # Global toast notification provider
│   │   ├── lib/
│   │   │   ├── supabase.ts                          # Supabase client & dev-only local fallback store
│   │   │   ├── gemini.ts                            # Edge Function client for AI review generation
│   │   │   ├── googleBusiness.ts                    # Google OAuth CSRF state, Place IDs & category mappers
│   │   │   ├── seoKeywords.ts                       # Keyword harvester, Google Maps Insights & Bad-Review De-Escalation
│   │   │   ├── socialAutopost.ts                    # Category-aware IG/FB post generator, Meta OAuth & queue CRUD
│   │   │   ├── adminStore.ts                        # RBAC helpers, Admin KPIs, Customers, Errors, Support & Platform Config
│   │   │   ├── errorReporter.ts                     # Global frontend crash reporter -> system_error_logs
│   │   │   └── validation.ts                        # URL allowlist validator, prompt-injection sanitizer & UUID helpers
│   │   ├── data/
│   │   │   └── questionPresets.ts                   # 8 neutral industry question presets
│   │   ├── components/
│   │   │   ├── Navbar.tsx                           # Multi-location header, badges, Social/Support & staff-only Admin link
│   │   │   ├── Footer.tsx                           # Accessible SaaS footer
│   │   │   ├── ProtectedRoute.tsx                   # Authenticated customer route guard
│   │   │   ├── AdminRoute.tsx                       # Strict RBAC guard (SUPER_ADMIN / SUPPORT_AGENT) for /admin/*
│   │   │   ├── ErrorBoundary.tsx                    # React error boundary wired to errorReporter
│   │   │   ├── QrCodeCard.tsx                       # QR standee card with SVG export & print
│   │   │   └── ConfigurationErrorScreen.tsx         # Production fail-closed missing-config screen
│   │   ├── features/
│   │   │   ├── admin/                               # TIER 2: Company Super-Admin Control Panel (isolated lazy chunks)
│   │   │   │   ├── AdminLayout.tsx                  # Dark slate-950 Company Console sidebar & live badge counts
│   │   │   │   ├── AdminOverviewPage.tsx            # /admin — Master KPI Command Center & service health strip
│   │   │   │   ├── AdminCustomersPage.tsx           # /admin/customers — Multi-tenant directory & override drawer
│   │   │   │   ├── AdminErrorMonitorPage.tsx        # /admin/errors — Live error stream, stack viewer & 1-click job retry
│   │   │   │   ├── AdminSupportDeskPage.tsx         # /admin/support — 3-pane Helpdesk + live customer diagnostics
│   │   │   │   └── AdminSystemSettingsPage.tsx      # /admin/settings — Global kill-switches, Gemini config & pings
│   │   │   ├── social/
│   │   │   │   └── SocialAutoPostPage.tsx           # /social-autopost — IG/FB OAuth, AI studio, Photo Library & queue
│   │   │   ├── support/
│   │   │   │   └── CustomerSupportPage.tsx          # /support — Customer ticket creation & live support thread
│   │   │   ├── seo/
│   │   │   │   └── SeoKeywordsPage.tsx              # /seo-keywords — Google Maps keyword sync, impressions & SERP sim
│   │   │   ├── reviews-manager/
│   │   │   │   └── LiveReviewsPage.tsx              # /live-reviews — Live sync, Bad-Review policy & AI auto-pilot
│   │   │   ├── private-feedback/
│   │   │   │   └── PrivateFeedbackInbox.tsx         # /inbox — 1-3★ Reputation Shield & WhatsApp resolver
│   │   │   ├── billing/
│   │   │   │   └── BillingPage.tsx                  # /billing — 4-tier pricing ($0/$29/$79/$199) & Stripe checkout
│   │   │   ├── destinations/
│   │   │   │   └── DestinationsPage.tsx             # /destinations — Google, TripAdvisor, Yelp, FB, Trustpilot, Zomato
│   │   │   ├── omnichannel/
│   │   │   │   └── InvitePage.tsx                   # /invites — WhatsApp, SMS, Email & CSV outreach
│   │   │   ├── staff/
│   │   │   │   └── StaffPage.tsx                    # /staff — Staff QR attribution & gamified leaderboard
│   │   │   ├── widgets/
│   │   │   │   └── EmbedWidgetPage.tsx              # /widgets — Floating badge, modal, banner & /embed/:slug snippets
│   │   │   └── qr-studio/
│   │   │       └── StandeeStudioModal.tsx           # Print-ready PDF Standee Studio
│   │   └── pages/
│   │       ├── LandingPage.tsx                      # Public marketing homepage
│   │       ├── AuthPage.tsx                         # Login, signup, forgot & reset password
│   │       ├── GoogleOAuthCallbackPage.tsx          # Google OAuth callback & CSRF check
│   │       ├── OnboardingPage.tsx                   # 5-step Google Business discovery wizard
│   │       ├── DashboardPage.tsx                    # Multi-location KPI overview
│   │       ├── QrStudioPage.tsx                     # QR campaigns & Standee Studio launcher
│   │       ├── QuestionBuilderPage.tsx              # Custom question prompt builder
│   │       ├── ReviewsPage.tsx                      # Historical review drafts log
│   │       ├── AnalyticsPage.tsx                    # 7-stage funnel analytics
│   │       ├── SettingsPage.tsx                     # Business profile, brand & auto-reply settings
│   │       ├── CustomerReviewPage.tsx               # Public /review/:slug & /r/:slug funnel
│   │       └── EmbedReviewPage.tsx                  # Lightweight /embed/:slug iframe widget
│   └── tests/                                       # 5 Automated Test Files (62/62 Passing)
│       ├── google-business.test.ts                  # OAuth scope/state, Place ID, category mapper & zero-token tests
│       ├── growth-os.test.ts                        # Social Auto-Post, Bad-Review De-Escalation, RBAC, Support & SQL tests
│       ├── saas-features.test.ts                    # 4-tier quotas, shield lifecycle, staff & standee tests
│       ├── seo-autoreply.test.ts                    # Keyword normalization, instant replies & SEO weaving tests
│       └── validation.test.ts                       # URL security, prompt injection, UUID & fact-extraction tests
├── app/                                             # Native Android Mobile Operations App (Kotlin + Android SDK 34)
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── AndroidManifest.xml                  # Permissions & activity config
│   │   │   ├── java/com/reviewflow/app/
│   │   │   │   └── MainActivity.kt                  # WebView, deep-link routing & AndroidBridge (8 native methods)
│   │   │   └── assets/
│   │   │       ├── index.html                       # 5-tab mobile app (JWT auth, 2-way sync, Social, Support, telemetry)
│   │   │       ├── qr-gen.js                        # Offline ISO-compliant QR generator (with Level-L fallback)
│   │   │       └── images/                          # Bundled mobile visual assets
│   │   └── build.gradle.kts                         # compileSdk 34, minSdk 26, targetSdk 34, JVM 17
│   ├── stitch_screens/                              # Design system reference screens
│   ├── build.gradle.kts                             # Root Gradle config
│   └── gradlew.bat                                  # Windows Gradle wrapper
├── supabase/
│   ├── migrations/                                  # All 6 sequential PostgreSQL + RLS migrations (000001–000006)
│   └── functions/                                   # All 9 production Deno Edge Functions
├── PROJECT_DOCUMENTATION.md                         # Full architecture, schema & platform reference manual
└── README.md                                        # Master product & engineering guide (this file)
```

---

## 🚀 Quickstart, Environment Setup & Android Build

### 1. Customer Web Portal & Company Admin Panel (`web/`)
```bash
cd web
npm install
npm run dev
```
Open `http://localhost:3000` (or the Vite URL printed in your terminal).
- In local development (`VITE_ENABLE_LOCAL_DEV_FALLBACK=true`), ReviewFlow runs with a **Zero-Crash Local Simulator** and includes a dev-only **Role Switcher** (`CUSTOMER` / `SUPPORT_AGENT` / `SUPER_ADMIN`) in the navbar so you can test both Tier 1 and Tier 2 (`/admin/*`) immediately.

### 2. Environment Configuration (`web/.env` & Supabase Secrets)
Copy `web/.env.example` to `web/.env` for cloud Supabase connectivity:
```env
# Public Frontend Variables (safe for Vite client bundle)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_PUBLIC_URL=https://app.yourdomain.com
VITE_META_APP_ID=your-meta-app-id
VITE_ENABLE_LOCAL_DEV_FALLBACK=false
```

Configure sensitive API keys strictly server-side via Supabase Secrets (never prefix with `VITE_`):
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
  STRIPE_PRICE_STARTER=price_... \
  STRIPE_PRICE_PRO=price_... \
  STRIPE_PRICE_ENTERPRISE=price_... \
  APP_BASE_URL=https://app.yourdomain.com \
  RESEND_API_KEY=re_... \
  TWILIO_ACCOUNT_SID=AC... \
  TWILIO_AUTH_TOKEN=... \
  CRON_SECRET=...
```

Apply all 6 database migrations and deploy all 9 Edge Functions:
```bash
supabase db push
supabase functions deploy generate-review google-business meta-social social-autopost admin-ops stripe-checkout stripe-webhook send-manager-alert track-analytics
```

### 3. Android Mobile Application (`app/`)
Ensure Android SDK (API 34) and Java 17+ / Android Studio JBR are installed:
```powershell
cd app
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleDebug
```
The compiled APK outputs to `app/app/build/outputs/apk/debug/app-debug.apk`. Install via ADB:
```powershell
adb install -r app\app\build\outputs\apk\debug\app-debug.apk
adb shell am start -n com.reviewflow.app.debug/com.reviewflow.app.MainActivity
```

---

## 🧪 Automated Test Suite (62/62 Passing) & Production Build

ReviewFlow runs 5 native Node.js test suites covering Google OAuth, Growth OS Social Auto-Post, Bad-Review De-Escalation, RBAC, Support Ticketing, SQL Migration Security, SaaS Billing, SEO Auto-Replies, and Security Validation:

```bash
cd web
npm test
npx tsc --noEmit
npm run build
```

```text
▶ Google Business Profile OAuth & Integration Test Suite         (15 tests)
▶ ReviewFlow Growth OS & Company Admin Test Suite                (12 tests)
▶ SaaS Features & Business Architecture Test Suite                (9 tests)
▶ SEO Search Keywords & AI Auto-Reply Test Suite                 (14 tests)
▶ Security & Validation Test Suite                               (12 tests)
────────────────────────────────────────────────────────────────────────────
ℹ tests 62 | suites 32 | pass 62 | fail 0 (100% Passing)
```

---

## ❓ Frequently Asked Questions (FAQ)

#### Q: How are Tier 1 (Customer App) and Tier 2 (Company Super-Admin Panel) separated?
**A:** Paying business owners use the Web Portal (`/dashboard`, `/social-autopost`, `/support`, etc.) and the Android Mobile App (`app/`) scoped strictly to their own `businesses` via PostgreSQL RLS. Your internal company team accesses `/admin/*` (`AdminRoute` + `SUPER_ADMIN` / `SUPPORT_AGENT` roles in `public.profiles`), which is lazy-loaded in isolated JS chunks and backed by `is_company_staff()` RLS policies and the `admin-ops` Edge Function.

#### Q: Can businesses choose between AI-generated images and their own real photos for Daily IG/FB Auto-Posts?
**A:** Yes! In `/social-autopost`, businesses pick **`AI_GENERATED`** (Gemini/Imagen tailored to their business category and signature items), **`BUSINESS_LIBRARY`** (rotates least-used real dish/shop photos uploaded to Supabase Storage `business-media`), or **`MIXED`**.

#### Q: How does ReviewFlow prevent embarrassing AI replies on 1★ or 2★ bad reviews?
**A:** By default (`Auto 4–5★ + Approve 1–3★`), positive reviews receive automatic SEO-enriched replies while 1–3★ reviews generate a diplomatic **Bad-Review De-Escalation** draft acknowledging the specific complaint topic with the manager's direct recovery contact—**strictly suppressing promotional SEO keyword stuffing**—and hold for 1-tap manager approval (unless the owner explicitly enables `Full Auto 1–5★`).

#### Q: How do errors from the Android app or failed Instagram posts reach our Company Admin team?
**A:** Every Edge Function (`meta-social`, `social-autopost`, `google-business`, `stripe-webhook`, etc.), the Web `ErrorBoundary`/`errorReporter.ts`, and the Android app's global crash listener automatically write structured rows into `system_error_logs`. They appear live in `/admin/errors` with stack traces, JSON context, **1-Click Job Retry**, and **Send Reconnect Alert**.

#### Q: Is the Negative Feedback Shield compliant with Google's review policies?
**A:** Yes. ReviewFlow never blocks customers from posting publicly; it offers a voluntary private resolution banner alongside an open direct link to Google Reviews.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

**ReviewFlow Growth OS** — *Turn Real Experiences into Genuine Reviews, Daily Social Growth & Effortless Operations.*
