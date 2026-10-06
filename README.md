# ReviewFlow 🌟 — Enterprise AI Review Assistant & Omnichannel SaaS Platform

> **“Turn real experiences into genuine reviews while protecting your reputation.”**
>
> ReviewFlow is an all-in-one, multi-location AI review generation, private negative feedback deflection shield, printable standee design studio, and omnichannel customer outreach SaaS platform.

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Typography](https://img.shields.io/badge/Font-Plus%20Jakarta%20Sans-indigo)](https://fonts.google.com/specimen/Plus+Jakarta+Sans)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20RLS-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Business Profile](https://img.shields.io/badge/Google%20Business%20Profile-API%20v1-4285F4?logo=google&logoColor=white)](https://developers.google.com/my-business)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Edge%20Functions-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Security](https://img.shields.io/badge/Security-Zero%20Client%20Tokens-brightgreen)](https://supabase.com/docs/guides/functions)
[![Tests](https://img.shields.io/badge/Tests-36%2F36%20Passing-success)](tests/)
[![Mobile](https://img.shields.io/badge/Mobile-100%25%20Responsive-brightgreen)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📑 Table of Contents

1. [📖 Product Vision & SaaS Architecture](#-product-vision--saas-architecture)
2. [🏛️ The 8 Core Enterprise Pillars](#️-the-8-core-enterprise-pillars)
3. [🔄 The Frictionless Customer Review Journey](#-the-frictionless-customer-review-journey)
4. [🛡️ Negative Feedback Deflection Shield & Private Inbox](#️-negative-feedback-deflection-shield--private-inbox)
5. [🌐 Multi-Platform Review Destinations Hub](#-multi-platform-review-destinations-hub)
6. [🖨️ Printable Standee Studio & PDF Engine](#️-printable-standee-studio--pdf-engine)
7. [💳 SaaS Monetization, Tiers & Quota Engine](#-saas-monetization-tiers--quota-engine)
8. [📲 Omnichannel Outreach (WhatsApp, SMS, Email, CSV)](#-omnichannel-outreach-whatsapp-sms-email-csv)
9. [👥 Staff Attribution & Gamification Leaderboard](#-staff-attribution--gamification-leaderboard)
10. [🤖 Live Reviews Sync & 1-Click AI Auto-Reply Composer](#-live-reviews-sync--1-click-ai-auto-reply-composer)
11. [🧩 Embeddable Social Proof Widgets](#-embeddable-social-proof-widgets)
12. [🏢 Google Business Profile OAuth & Owner Onboarding](#-google-business-profile-oauth--owner-onboarding)
13. [🛡️ Security Hardening & Zero-Leakage Architecture](#️-security-hardening--zero-leakage-architecture)
14. [🗄️ Database Schema, Migrations & RLS Policies](#️-database-schema-migrations--rls-policies)
15. [🗂️ Detailed Project Directory Structure](#️-detailed-project-directory-structure)
16. [🚀 Quickstart & Development Server](#-quickstart--development-server)
17. [🧪 Automated Test Suite & Production Build](#-automated-test-suite--production-build)
18. [❓ Frequently Asked Questions (FAQ)](#-frequently-asked-questions-faq)
19. [📄 License](#-license)

---

## 📖 Product Vision & SaaS Architecture

### Why ReviewFlow?
Every physical and online business faces two fundamental challenges:
1. **The Positive Review Desert**: Over 90% of delighted customers walk out without writing a review due to *blank-screen paralysis* and keyboard fatigue.
2. **The 1-Star Blindside**: Frustrated customers who encountered minor service mishaps immediately post a permanent 1-star public Google review because there was no instant, private channel to reach the management.

### The ReviewFlow Solution
ReviewFlow solves both problems simultaneously:
- **For Happy Customers (4★ & 5★)**: Provides an effortless, anonymous mobile questionnaire that synthesizes customer-confirmed facts into an authentic first-person review draft with 1-click clipboard copy and routing to Google, TripAdvisor, Yelp, Facebook, Trustpilot, or Zomato.
- **For Critical Customers (1★ to 3★)**: Activates a **Private Negative Feedback Shield** that gives the customer an immediate direct line to the manager to resolve their grievance privately via WhatsApp or phone before public damage occurs.
- **Full Ethical Compliance**: Zero forced gating. Customers always retain an open button to proceed directly to Google or public platforms, maintaining 100% compliance with Google Maps Contributed Content policies.

```
                            ┌────────────────────────────────────────┐
                            │    ReviewFlow Enterprise Architecture   │
                            └───────────────────┬────────────────────┘
                                                │
         ┌────────────────────────┬─────────────┴────────────┬────────────────────────┐
         ▼                        ▼                          ▼                        ▼
 1. REPUTATION SHIELD    2. MULTI-PLATFORM          3. STANDEE STUDIO        4. SAAS BILLING & TIERS
   Private Deflection       Destination Hub            Print-Ready PDF           Free (30 reviews/mo)
   Inbox & Direct WhatsApp  Google, TripAdvisor,       Table Tents (A5),         Starter (200/mo)
   Resolution with Mgr      Yelp, Facebook, etc.       Acrylic Counter Stands,   Pro & Enterprise
                                                       Window & Bill Inserts
         │                        │                          │                        │
         ▼                        ▼                          ▼                        ▼
 5. OMNICHANNEL INVITES  6. STAFF ATTRIBUTION       7. LIVE REVIEWS & AI     8. SOCIAL PROOF WIDGETS
   WhatsApp 1-Click Link,   Waiters & Team Leader-     Auto-Reply Generator      Floating Badge, Modals,
   SMS, Email & CSV Bulk    board & QR tracking        Empathetic synthesis      Copyable embed HTML/JS
```

---

## 🏛️ The 8 Core Enterprise Pillars

| Pillar | Route | Description | Key Capabilities |
|:---|:---|:---|:---|
| **1. Reputation Shield** | `/inbox` | Negative feedback deflection & private resolution | Catches 1-3★ sentiment, manager inbox, status tracking (`UNRESOLVED` ➔ `CONTACTED` ➔ `RESOLVED`), 1-tap WhatsApp outreach. |
| **2. Multi-Platform Hub** | `/destinations` | Cross-platform review distribution | Connects Google, TripAdvisor, Yelp, Facebook, Trustpilot, Zomato; allows customers to choose their preferred platform. |
| **3. Standee Studio** | `/qr-studio` | Visual print designer & instant PDF generator | A5 Table Tents, Acrylic Counter Stands, Window Stickers, and Bill Slips with live preview and browser print engine. |
| **4. SaaS Monetization** | `/billing` | Stripe-ready 4-tier subscription billing | Free, Starter, Pro, Enterprise tiers with dynamic review quotas, standee limits, and real-time monthly usage progress bars. |
| **5. Omnichannel Outreach** | `/invites` | Direct review request delivery | 1-click WhatsApp message triggers, mobile SMS, email mailto generator, and CSV bulk campaign guidelines. |
| **6. Staff Leaderboard** | `/staff` | Waiter and team review attribution | Attributed QR codes (`?staff=ID`), team leaderboards, star ratings average, and Gold/Silver/Bronze podium rankings. |
| **7. Live Reviews & AI Replies**| `/live-reviews`| Real-time reputation management | Centralized review feed across platforms, sentiment filtering, and 1-click empathetic AI auto-reply synthesis. |
| **8. Social Proof Widgets** | `/widgets` | Website embeddable proof widgets | Floating review badges, review funnel popups, and footer CTA banners with copyable `<script>` integration. |

---

## 🔄 The Frictionless Customer Review Journey

The customer review flow (`/review/:slug` or `/r/:slug`) is **100% login-free** and completes in under **45 seconds**:

```
┌───────────┐      ┌────────────┐      ┌─────────────┐      ┌───────────┐      ┌──────────┐      ┌──────────┐      ┌───────────┐
│ 1. SCAN   │ ───> │ 2. ANSWER  │ ───> │ 3. CONFIRM  │ ───> │ 4. WRITE  │ ───> │ 5. EDIT  │ ───> │ 6. COPY  │ ───> │ 7. GOOGLE │
│ Table QR  │      │ Quick-Tap  │      │ Experience  │      │ AI Draft  │      │ Personal │      │ Text to  │      │ Paste &   │
│ or Stand  │      │ Chips      │      │ Bullet List │      │ Synthesis │      │ Rewrites │      │ Clipbrd  │      │ Publish   │
└───────────┘      └────────────┘      └─────────────┘      └───────────┘      └──────────┘      └──────────┘      └───────────┘
```

1. **Step 1 — Share (`QUESTIONS`)**: Customer taps 3–5 experience chips (food ordered, service quality, ambiance, highlights).
2. **Step 2 — Confirm (`CONFIRM_FACTS`)**: Fact-extraction screen validates exact points shared with zero AI hallucination.
3. **Step 3 — Draft & Edit (`DRAFT_EDIT`)**: Editable first-person draft generated with 5 plain-language rewrite pills:
   - *"Make it shorter"*
   - *"Make it more natural"*
   - *"Make it friendlier"*
   - *"Make it more detailed"*
   - *"Try another version"*
4. **Step 4 — Copy & Direct (`COPIED_SUCCESS`)**: 1-click clipboard copy, confirmation modal, and immediate redirection to Google Reviews or alternative platforms.

---

## 🛡️ Negative Feedback Deflection Shield & Private Inbox

```
                                  [ Customer Experience Detected ]
                                                 │
                                 ┌───────────────┴───────────────┐
                                 ▼                               ▼
                      Positive Sentiment (4-5★)         Mixed/Critical (1-3★)
                                 │                               │
                                 ▼                               ▼
                      Direct to Public Review         "Direct Manager Resolution"
                     (Google, TripAdvisor, etc.)                 Banner
                                                                 │
                                                   ┌─────────────┴─────────────┐
                                                   ▼                           ▼
                                          Customer Submits            Customer Chooses
                                           Private Complaint           to Post Publicly
                                                   │                   (Ethical Compliance)
                                                   ▼                           │
                                         Private Manager Inbox                 ▼
                                         (Alert Badge & WhatsApp)         Google Reviews
```

- **Customer Shield Banner**: If a customer flags an issue or submits critical feedback, a compassionate resolution banner offers direct management intervention.
- **Private Complaint Modal**: Customer provides their name, phone/email, and specifics of what went wrong.
- **Manager Inbox (`/inbox`)**:
  - Live complaint feed with sentiment tags (`CRITICAL`, `NEUTRAL`).
  - 1-click **WhatsApp Customer** button pre-filled with an apology and offer to make things right.
  - Lifecycle state machine: `UNRESOLVED` ➔ `CONTACTED` ➔ `RESOLVED`.
  - Navbar alert badge displaying unread/unresolved complaint counts in real time.

---

## 🌐 Multi-Platform Review Destinations Hub

ReviewFlow supports directing reviews across major global review platforms (`/destinations`):

- 🔵 **Google Reviews**: Direct Place ID write-review links (`https://search.google.com/local/writereview?placeid=...`).
- 🟢 **TripAdvisor**: User review links for hospitality and restaurants.
- 🔴 **Yelp**: Direct business review links.
- 🔷 **Facebook Reviews**: Business page recommendation links.
- ⭐️ **Trustpilot**: Service and e-commerce review profiles.
- 🍅 **Zomato**: Restaurant and dining directory links.

When multiple destinations are enabled, customers on the success screen can select their preferred platform or post to multiple platforms with 1-click text copying.

---

## 🖨️ Printable Standee Studio & PDF Engine

ReviewFlow includes a built-in print design studio accessible from `/qr-studio`:

- **Supported Print Formats**:
  - **A5 Table Tent (Foldable)**: Dual-sided fold for restaurant and cafe tables (`148 x 210 mm`).
  - **Acrylic Counter Stand**: Clean vertical design for reception desks and billing counters (`100 x 150 mm`).
  - **Window / Door Sticker**: Square high-visibility entrance and exit decals (`120 x 120 mm`).
  - **Bill / Receipt Slip**: Compact inserts placed directly inside guest bill folders (`80 x 120 mm`).
- **Customization Features**:
  - Real-time color accent palette selector.
  - Customizable call-to-action headers and subheadings.
  - High-resolution dynamic QR code rendering via SVG.
  - Native browser `@media print` CSS engine for 1-click PDF download and physical printing.

---

## 💳 SaaS Monetization, Tiers & Quota Engine

ReviewFlow operates as a complete commercial SaaS platform with 4 tiered subscription plans (`/billing`):

| Tier | Price | Monthly Reviews | QR Standees | Team Members | Ideal For |
|:---|:---|:---|:---|:---|:---|
| **Free** | $0/mo | 30 reviews | 1 Standee | 1 Staff | Solo shops & testing |
| **Starter** | $29/mo | 200 reviews | 5 Standees | 5 Staff | Cafes & local boutiques |
| **Pro** ⭐ | $79/mo | 1,000 reviews | Unlimited | 25 Staff | High-volume restaurants & salons |
| **Enterprise** | $199/mo | Unlimited | Unlimited | Unlimited | Multi-location chains & franchises |

- **Usage Progress Bar**: Live visual meter tracking current month's review volume against quota limit.
- **Automatic Quota Guards**: Gracefully flags when monthly limits are approaching and provides 1-click tier upgrades.

---

## 📲 Omnichannel Outreach (WhatsApp, SMS, Email, CSV)

Not all customers scan QR codes at physical counters. ReviewFlow provides omnichannel direct invite mechanisms (`/invites`):

- 💬 **WhatsApp 1-Click Invite**: Generates an encoded `https://wa.me/...` link with personalized customer greeting and review link.
- 📱 **Native Mobile SMS**: Direct `sms:` link formatting ready to send from mobile devices.
- ✉️ **Formatted Email**: Pre-composed `mailto:` links with clean subject lines and body copy.
- 📊 **Bulk CSV Guidelines**: Step-by-step instructions and templates for importing customer lists and dispatching batch review campaigns.

---

## 👥 Staff Attribution & Gamification Leaderboard

Turn review collection into an engaging team incentive program (`/staff`):

- **Attributed QR Codes**: Append staff identifiers to review URLs (`https://reviewflow.app/r/limra-bakery?staff=rahul_01`).
- **Staff Directory**: Add team members with specific roles (Head Chef, Senior Waiter, Front Desk).
- **Gamified Leaderboard**:
  - Real-time review count tracking per team member.
  - Average customer star rating calculation.
  - Gold (#1), Silver (#2), and Bronze (#3) ranking badges.

---

## 🤖 Live Reviews Sync & 1-Click AI Auto-Reply Composer

Manage incoming public reviews in a centralized hub (`/live-reviews`):

- **Unified Reviews Feed**: Displays customer reviews with platform logos, star ratings, and timestamps.
- **Rating Filters**: Instant tabs for All, Positive (4-5★), and Critical (1-3★) reviews.
- **Empathetic AI Auto-Reply Composer**:
  - Automatically assesses review sentiment and customer points.
  - Crafts an appreciative thank-you for 5★ reviews, or an empathetic, solution-oriented response for critical reviews.
  - Allows full manual editing before publishing.

---

## 🧩 Embeddable Social Proof Widgets

Display verified customer reviews directly on external company websites (`/widgets`):

- **Widget Formats**:
  - **Floating Badge**: Sleek fixed bottom-right badge displaying star ratings and review counts.
  - **Review Funnel Modal**: Interactive popup that invites website visitors to leave a review.
  - **Banner CTA**: Responsive full-width website section with direct action buttons.
- **1-Click Integration**: Copyable `<script>` and `<iframe>` HTML snippets supporting both Light and Dark themes.

---

## 🏢 Google Business Profile OAuth & Owner Onboarding

- **Official Google OAuth Scope**: `https://www.googleapis.com/auth/business.manage` (+ `openid email profile`).
- **CSRF State Verification**: Cryptographically generated OAuth state tokens validated upon callback via `verifyOAuthState()`.
- **Location Discovery API**:
  - Queries Google My Business Account Management and Business Information APIs.
  - Extracts verified Place IDs, store codes, categories, and physical addresses.
- **Idempotent Storage**: Prevents duplicate location entries in PostgreSQL.
- **Soft Disconnect**: Owners can unlink Google anytime without losing custom QR campaigns, standees, or historical reviews.

---

## 🛡️ Security Hardening & Zero-Leakage Architecture

| Security Domain | Implementation Details | Verification |
|:---|:---|:---|
| **Google OAuth Secrets** | Client secrets and refresh tokens are stored exclusively server-side in `google_oauth_connections`; never exposed to browser. | `google-business.test.ts` |
| **Gemini API Key** | `GEMINI_API_KEY` is injected as a serverless Supabase secret; never bundled into the client Vite build. | Audit PASS |
| **URL Security Regex** | Enforces HTTPS and whitelisted domains (`search.google.com`, `maps.google.com`, `g.page`). | `validation.test.ts` |
| **Prompt Injection Defense** | Strips HTML tags, redacts instruction injection patterns, and caps inputs at 500 characters. | `validation.test.ts` |
| **Database RLS Policies** | All 10 database tables enforce strict multi-tenant Row Level Security. | Migrations 000001–000004 |
| **Customer Anonymity** | Public customer reviews require zero accounts, passwords, cookies, or auth tokens. | System Architecture |

---

## 🗄️ Database Schema, Migrations & RLS Policies

ReviewFlow includes 4 production SQL migrations located in `supabase/migrations/`:

1. **`20260928000001_security_hardening_audit.sql`**: Core multi-tenant architecture (`businesses`, `business_settings`, `review_questions`, `qr_campaigns`, `review_sessions`).
2. **`20260928000002_fix_rls_recursion.sql`**: High-throughput subquery optimizations preventing RLS recursion.
3. **`20260928000003_google_business_profile.sql`**: Google Business Profile integration columns and `google_oauth_connections` secure vault.
4. **`20261006000004_pro_saas_expansion.sql`**:
   - `subscriptions`: Stripe plan tracking, status, and monthly review quotas.
   - `private_feedbacks`: Customer complaint interception records, sentiments, and resolution notes.
   - `business_staff`: Team directory, assigned campaigns, and review counts.
   - `business_review_destinations`: Multi-platform destinations (TripAdvisor, Yelp, Facebook, etc.).
   - `synced_reviews`: Cross-platform reviews cache and AI auto-reply drafts.

---

## 🗂️ Detailed Project Directory Structure

```
ReviewFlow/
├── index.html                                 # Root HTML with Google Fonts Plus Jakarta Sans
├── package.json                               # Dependencies & scripts
├── vite.config.ts                             # Vite build configuration with manual chunk splitting
├── tsconfig.json                              # Strict TypeScript configuration
├── tailwind.config.js                         # Tailwind theme & design tokens
├── README.md                                  # Complete product & architecture documentation
├── src/
│   ├── main.tsx                               # React DOM root entry point
│   ├── App.tsx                                # Central routing, layout wrapper & toast provider
│   ├── index.css                              # Plus Jakarta Sans typography & global CSS rules
│   ├── types/
│   │   └── index.ts                           # Comprehensive TypeScript domain models & types
│   ├── context/
│   │   ├── AuthContext.tsx                    # Supabase Auth & Google OAuth provider
│   │   ├── BusinessContext.tsx                # Master multi-location business & SaaS state
│   │   └── NotificationContext.tsx            # Global toast notification system
│   ├── lib/
│   │   ├── googleBusiness.ts                  # Google OAuth state CSRF, API adapters & categories
│   │   ├── supabase.ts                        # Supabase client & local mock storage fallback
│   │   ├── gemini.ts                          # AI review synthesis edge client
│   │   └── validation.ts                      # URL validator, input sanitizer & UUID helpers
│   ├── data/
│   │   └── questionPresets.ts                 # 8 neutral industry question presets
│   ├── components/
│   │   ├── Navbar.tsx                         # Header with location switcher, badges & dropdowns
│   │   ├── Footer.tsx                         # Semantic accessible footer
│   │   ├── ProtectedRoute.tsx                 # Route guard for owner dashboard pages
│   │   ├── ErrorBoundary.tsx                  # React error boundary
│   │   ├── QrCodeCard.tsx                     # Standee card with SVG download & print
│   │   └── ConfigurationErrorScreen.tsx       # Production missing-config guidance
│   ├── features/
│   │   ├── private-feedback/
│   │   │   └── PrivateFeedbackInbox.tsx       # Negative feedback interception & WhatsApp resolver
│   │   ├── destinations/
│   │   │   └── DestinationsPage.tsx           # Multi-platform review destinations manager
│   │   ├── billing/
│   │   │   └── BillingPage.tsx                # 4-tier SaaS pricing cards & quota tracking
│   │   ├── omnichannel/
│   │   │   └── InvitePage.tsx                 # WhatsApp, SMS, Email & CSV review invites
│   │   ├── staff/
│   │   │   └── StaffPage.tsx                  # Staff attribution directory & gamified leaderboard
│   │   ├── reviews-manager/
│   │   │   └── LiveReviewsPage.tsx            # Live reviews monitoring & 1-click AI auto-replies
│   │   ├── widgets/
│   │   │   └── EmbedWidgetPage.tsx            # Social proof embed widgets (badge, modal, banner)
│   │   └── qr-studio/
│   │       └── StandeeStudioModal.tsx         # Print-ready Standee Studio (Table Tent, Acrylic, etc.)
│   └── pages/
│       ├── LandingPage.tsx                    # Public marketing homepage
│       ├── AuthPage.tsx                       # Login & signup
│       ├── GoogleOAuthCallbackPage.tsx        # Google OAuth callback & CSRF verification
│       ├── OnboardingPage.tsx                 # 5-step Google location discovery wizard
│       ├── DashboardPage.tsx                  # Multi-location owner metrics overview
│       ├── QrStudioPage.tsx                   # QR Campaign generator & Standee trigger
│       ├── QuestionBuilderPage.tsx            # Custom question prompt editor
│       ├── ReviewsPage.tsx                    # Historical customer review drafts
│       ├── AnalyticsPage.tsx                  # 7-stage conversion funnel analytics
│       ├── SettingsPage.tsx                   # Business profile & brand customization
│       └── CustomerReviewPage.tsx             # 4-stage mobile-first customer review flow
├── supabase/
│   ├── migrations/
│   │   ├── 20260928000001_security_hardening_audit.sql
│   │   ├── 20260928000002_fix_rls_recursion.sql
│   │   ├── 20260928000003_google_business_profile.sql
│   │   └── 20261006000004_pro_saas_expansion.sql
│   └── functions/
│       ├── generate-review/                   # Gemini 2.5 Flash review synthesis Edge Function
│       └── google-business/                   # Google My Business API Edge Function
├── tests/
│   ├── google-business.test.ts                # OAuth state, Place ID & category mapper tests
│   ├── validation.test.ts                     # URL security, sanitization & presets tests
│   └── saas-features.test.ts                  # SaaS tiers, deflection shield, staff & print tests
└── android-legacy/                            # Native Android Kotlin companion project
```

---

## 🚀 Quickstart & Development Server

### 1. Prerequisites
- **Node.js**: v20 or v22+ (tested on Node v24)
- **npm**: v10+

### 2. Installation
```bash
git clone https://github.com/arfat87/ReviewFlow.git
cd ReviewFlow
npm install
```

### 3. Environment Setup (Optional for Local Dev)
ReviewFlow includes a **Zero-Crash Local Mock Simulator**. You can run and test every single feature immediately without Supabase cloud credentials.

For production Supabase connectivity, create a `.env` file:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_ENABLE_LOCAL_DEV_FALLBACK=true
```

### 4. Start the Application
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) (or the port specified in terminal).

---

## 🧪 Automated Test Suite & Production Build

### Run Unit & Integration Tests
ReviewFlow uses Node.js's native test runner for lightning-fast test execution:

```bash
npm test
```

```
▶ Google Business Profile OAuth & Integration Test Suite (11.2ms)
  ✔ Google OAuth Scope & State Protection
  ✔ generateGoogleReviewUrl
  ✔ mapGoogleCategoryToBusinessCategory
  ✔ Industry Question Presets Availability
  ✔ Zero Client-Side Token Exposure Guarantee

▶ SaaS Features & Business Architecture Test Suite (10.3ms)
  ✔ Subscription Tier Limits & Billing Matrix (Free, Starter, Pro, Enterprise)
  ✔ Multi-Platform Review Destinations (Google, TripAdvisor, Yelp, Facebook, etc.)
  ✔ Reputation Protection: Negative Feedback Shield (UNRESOLVED -> CONTACTED -> RESOLVED)
  ✔ Staff Attribution & Gamification Leaderboard
  ✔ Standee Studio Specifications (Table Tent, Counter Stand, Window, Bill Slip)

▶ Security & Validation Test Suite (14.2ms)
  ✔ validateGoogleReviewUrl
  ✔ sanitizeCustomerInput
  ✔ Session Constraints
  ✔ UUID Integrity
  ✔ Industry Question Presets & Neutrality
  ✔ Fact Extraction & Confirmation Integrity

ℹ tests 36 | suites 19 | pass 36 | fail 0 (100% Passing)
```

### Type Check & Production Vite Build
```bash
# Strict TypeScript validation
npx tsc --noEmit

# Production bundle compilation
npm run build
```

---

## ❓ Frequently Asked Questions (FAQ)

#### Q: Is the Negative Feedback Shield compliant with Google's policies?
**A:** Yes. Unlike illegal "review gating" systems that forbid customers from accessing Google, ReviewFlow offers a proactive, voluntary option: *"Would you like to resolve this privately with management?"* Customers who still wish to post publicly are never blocked and can proceed to Google with a single tap.

#### Q: Do customers have to install an app or create an account?
**A:** Never. The customer flow is 100% web-based, mobile-optimized, and requires zero logins, passwords, or personal data to generate a review.

#### Q: Can I print standees for multiple restaurant tables?
**A:** Yes. In `/qr-studio`, you can create campaigns named "Table 1", "Table 2", "Counter", or "Bar", assign specific staff members, and print customized A5 Table Tents or Acrylic counter stands for each station.

#### Q: How does staff attribution work?
**A:** Each staff member receives a unique link and QR code. When customers submit reviews through that code, the review count and star ratings automatically increment on the team's leaderboard in `/staff`.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

**ReviewFlow** — *Turn Real Experiences into Genuine Reviews.*
