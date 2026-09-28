# ReviewFlow 🌟 — Customer Review Writing Assistant & Multi-Location SaaS Platform

> **“Turn real experiences into genuine reviews.”**
>
> The ethical review assistant that helps customers who genuinely want to leave a Google review but do not know what to write. Guides customers seamlessly through:
> **SCAN → ANSWER → CONFIRM → WRITE → EDIT → COPY → GOOGLE**

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Typography](https://img.shields.io/badge/Font-Plus%20Jakarta%20Sans-indigo)](https://fonts.google.com/specimen/Plus+Jakarta+Sans)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20RLS-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Business Profile](https://img.shields.io/badge/Google%20Business%20Profile-API%20v1-4285F4?logo=google&logoColor=white)](https://developers.google.com/my-business)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Edge%20Functions-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Security](https://img.shields.io/badge/Security-Zero%20Client%20Tokens-brightgreen)](https://supabase.com/docs/guides/functions)
[![Tests](https://img.shields.io/badge/Tests-27%2F27%20Passing-success)](tests/google-business.test.ts)
[![Mobile](https://img.shields.io/badge/Mobile-100%25%20Responsive-brightgreen)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📑 Table of Contents

1. [📖 Product Vision & Architecture](#-product-vision--architecture)
2. [🏢 Google Business Profile Integration & Owner Onboarding](#-google-business-profile-integration--owner-onboarding)
3. [🔄 The Core Customer Journey (100% Login-Free)](#-the-core-customer-journey-100-login-free)
4. [✨ Core Features & Capabilities](#-core-features--capabilities)
5. [📝 8 Neutral Industry Question Presets](#-8-neutral-industry-question-presets)
6. [📊 Full 7-Stage Conversion Funnel](#-full-7-stage-conversion-funnel)
7. [📱 Modern Typography & Mobile-First UI](#-modern-typography--mobile-first-ui)
8. [🛡️ Security Hardening & Zero-Leakage Architecture](#️-security-hardening--zero-leakage-architecture)
9. [⚖️ Google Review Compliance & Ethical Guarantees](#️-google-review-compliance--ethical-guarantees)
10. [🏛️ System Architecture & Data Flow](#️-system-architecture--data-flow)
11. [🗄️ Database Schema, Migrations & RLS](#️-database-schema-migrations--rls)
12. [🗂️ Detailed Project Directory Structure](#️-detailed-project-directory-structure)
13. [🚀 Quickstart & Installation](#-quickstart--installation)
14. [🔑 Google Cloud Console & OAuth Configuration](#-google-cloud-console--oauth-configuration)
15. [📦 Supabase Cloud Deployment & Edge Functions](#-supabase-cloud-deployment--edge-functions)
16. [🤖 Companion Android App (`android-legacy/`)](#-companion-android-app-android-legacy)
17. [🧪 Automated Test Suite & Verification](#-automated-test-suite--verification)
18. [❓ Troubleshooting & FAQ](#-troubleshooting--faq)
19. [📄 License](#-license)

---

## 📖 Product Vision & Architecture

### Why ReviewFlow?
Every business experiences this reality: hundreds of satisfied customers walk through their doors every week, yet fewer than 2% take the time to post a Google Review.

When asked why, customers say:
* **Blank-Screen Paralysis**: *"I want to give 5 stars, but I never know what to write."*
* **Time Pressure**: Typing out multiple sentences on a smartphone keyboard while exiting a store feels cumbersome.
* **Procrastination**: *"I'll write it when I get home"* — within 30 minutes, the moment is lost.

### What ReviewFlow Is
ReviewFlow is an **AI-Assisted Customer Review Writing SaaS Platform**:
* It **never** fabricates fake reviews.
* It **never** auto-submits to Google.
* It **never** gates, filters, or blocks negative or neutral feedback.
* It guides real customers to confirm their real experience and provides an editable first-person draft they post themselves.

### Strict Customer vs. Owner Separation
* **Review-Writing Customers**:
  * Scan a physical QR standee or tap a direct link (`/review/:slug` or `/r/:slug`).
  * **Zero authentication required**: no email, no password, no Google OAuth, no cookies.
  * Frictionless, anonymous, privacy-preserving review drafting.
* **Business Owners & Location Managers**:
  * Authenticate via **Google Business Profile OAuth 2.0** or email/password.
  * Discover and link Google Business locations with verified Place IDs.
  * Customize question prompts, monitor QR campaigns, and analyze conversion funnels.

---

## 🏢 Google Business Profile Integration & Owner Onboarding

ReviewFlow features an official, production-ready Google Business Profile integration enabling business owners and multi-location managers to link their Google presence in seconds:

```
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│ 1. GOOGLE OAUTH │ ───> │ 2. DISCOVER     │ ───> │ 3. CONFIRM      │ ───> │ 4. SEED PRESET  │ ───> │ 5. FIRST QR     │
│ Connect via     │      │ Select from     │      │ Verify Address, │      │ Pick Questions  │      │ Standee Ready   │
│ business.manage │      │ Account & Locs  │      │ Place ID & URL  │      │ for Category    │      │ to Print & Test │
└─────────────────┘      └─────────────────┘      └─────────────────┘      └─────────────────┘      └─────────────────┘
```

### 1. Official Google OAuth 2.0 Scope
* **Scope**: `https://www.googleapis.com/auth/business.manage` (+ `openid email profile`).
* **CSRF State Verification**: Cryptographically generated state token stored in `sessionStorage` and verified upon callback via `verifyOAuthState()`. Single-use protection prevents CSRF replay attacks.
* **Callback Handler**: Dedicated route `/auth/google-callback` handles authorization codes, catches user cancellations gracefully, and routes new owners to `/onboarding` and returning owners to `/dashboard`.

### 2. Multi-Location Discovery
* Edge Function action `get-accounts` calls the Google My Business Account Management API:
  `GET https://mybusinessaccountmanagement.googleapis.com/v1/accounts`
* Edge Function action `get-locations` calls the Business Information API with readMask:
  `GET https://mybusinessbusinessinformation.googleapis.com/v1/{accountName}/locations?readMask=name,title,storeCode,primaryCategory,addressLines,locality,administrativeArea,postalCode,primaryPhone,websiteUri,metadata.placeId`
* Automatically de-duplicates locations, extracts Place IDs, formats addresses, and infers categories.

### 3. Automatic Google Review Destination Link
* Automatically generates verified direct write-review links from Place ID:
  `https://search.google.com/local/writereview?placeid={placeId}`
* Tested and verified against strict domain security regex (`search.google.com`, `maps.google.com`, `g.page`).

### 4. Idempotent Linking & Data Integrity
* Database migration `20260928000003_google_business_profile.sql` enforces unique mapping per owner:
  `CREATE UNIQUE INDEX uq_businesses_owner_google_location ON public.businesses(owner_id, google_location_resource_name)`
* Re-authenticating or refreshing updates existing business records without creating duplicates.

### 5. Soft Disconnect Semantics
* Disconnecting Google sets `google_connection_status = 'DISCONNECTED'`.
* **Zero Data Loss**: Existing ReviewFlow QR standees, custom questions, drafted reviews, and campaign analytics remain 100% active and preserved.

---

## 🔄 The Core Customer Journey (100% Login-Free)

ReviewFlow executes a clean, transparent 7-step customer experience designed to take under 45 seconds:

```
┌───────────┐      ┌────────────┐      ┌─────────────┐      ┌───────────┐      ┌──────────┐      ┌──────────┐      ┌───────────┐
│ 1. SCAN   │ ───> │ 2. ANSWER  │ ───> │ 3. CONFIRM  │ ───> │ 4. WRITE  │ ───> │ 5. EDIT  │ ───> │ 6. COPY  │ ───> │ 7. GOOGLE │
│ Table QR  │      │ Quick-Tap  │      │ Experience  │      │ AI Draft  │      │ Personal │      │ Text to  │      │ Paste &   │
│ or Stand  │      │ Chips      │      │ Bullet List │      │ Synthesis │      │ Rewrites │      │ Clipbrd  │      │ Publish   │
└───────────┘      └────────────┘      └─────────────┘      └───────────┘      └──────────┘      └──────────┘      └───────────┘
```

### The 4 Guided On-Screen Stages (`CustomerReviewPage.tsx`):

1. **Stage 1 — Share (`QUESTIONS`):**
   * Customer scans a QR code and is presented with 3–5 experience questions.
   * Quick-tap chips allow selecting ordered items, service quality, ambiance, and highlights with single taps.
   * Tapping **"Check Your Experience"** validates answers and records `QUESTIONS_COMPLETED`.

2. **Stage 2 — Confirm (`CONFIRM_FACTS`):**
   * Displays **"Check Your Experience"** with the subheading **"Here’s What You Shared"**.
   * Bullet list derived strictly from the customer's answers with zero hallucination.
   * Two clear options:
     * **"Looks Correct — Draft My Review"** (advances to AI synthesis and records `FACTS_CONFIRMED`).
     * **"Edit My Answers"** (returns to Stage 1 with all selected chips and inputs preserved).

3. **Stage 3 — Draft & Edit (`DRAFT_EDIT`):**
   * Screen header: **"Your Review Draft"**.
   * Prominent Trust Banner: *"You're in control. This draft is based only on what you shared. Feel free to edit anything before copying."*
   * Interactive editable textarea containing the draft written in first-person (*"I / we"*).
   * **5 Plain-Language Rewrite Pills:**
     * **"Make it shorter"** (condenses into 1–2 punchy sentences)
     * **"Make it more natural"** (conversational everyday tone)
     * **"Make it friendlier"** (warm, appreciative phrasing)
     * **"Make it more detailed"** (incorporates full specifics of the confirmed facts)
     * **"Try another version"** (fresh phrasing variation of the same facts)
   * **Strict 3-Regeneration Limit**: Counter clearly shows remaining attempts (e.g. `2 of 3 rewrites left`). Once reached, rewrite options disable and the customer is guided to edit directly.

4. **Stage 4 — Copy & Direct to Google (`COPIED_SUCCESS`):**
   * Large primary button: **"Copy & Open Google Reviews"** (or secondary direct link).
   * Copies draft to clipboard and immediately opens the verified Google Review destination in a new tab.
   * Visual celebration screen with step-by-step paste guidance:
     * *Step 1: Your text is copied!*
     * *Step 2: Paste your thoughts into Google's review box.*
     * *Step 3: Select your star rating and tap Post.*
   * Records `REVIEWS_COPIED` and `GOOGLE_CLICKS` analytics events.

---

## ✨ Core Features & Capabilities

* 🏢 **Google Business Profile OAuth 2.0**: Discover accounts, select multiple locations, and sync verified Place IDs.
* ⚡ **5-Step Onboarding Wizard**: Connect Google → Select Location → Confirm Details → Seed Questions → Generate First Standee.
* 📱 **Frictionless Customer Review Flow**: Public mobile-optimized flow with zero authentication, fast chip selectors, and freeform text fallback.
* 🔒 **Fact Extraction & Anti-Hallucination Guardrails**: AI drafts strictly reflect customer-confirmed bullet points without fabricating experiences.
* 🎨 **5 Plain-Language Rewrite Options**: Shorten, make natural, make friendlier, add details, or try another variation.
* 🛡️ **Zero Token & Secret Leakage**: API keys, OAuth tokens, and client secrets are stored exclusively server-side in Supabase Edge Functions and RLS-protected tables.
* 📊 **Full 7-Stage Conversion Funnel**: Live analytics tracking scans, starts, question completions, fact confirmations, drafts, copies, and Google clicks.
* 🏷️ **Dynamic Multi-Location QR Generator**: Generate standalone SVG/PNG standees with custom campaign codes and location tags.
* 🌐 **Multi-Lingual Review Generation**: Native support for English, Hinglish, Hindi, Bengali, Spanish, and French.
* 🎯 **8 Industry Question Presets**: Pre-configured question sets for Restaurants, Hotels, Salons, Gyms, Healthcare, Retail, Automotive, and Professional Services.
* 💻 **Offline & Local Development Simulator**: Complete mock data engine allows running the app locally without active internet or third-party API keys.

---

## 📝 8 Neutral Industry Question Presets

ReviewFlow includes 8 pre-seeded, Google-compliant question presets located in `src/data/questionPresets.ts`:

| Industry Preset | Questions Included | Sample Quick-Tap Chips | Tone Style |
|:---|:---|:---|:---|
| **Restaurants & Dining** | 5 | Main Course, Specialty Dish, Fresh and hot, Warm and attentive | Casual, warm |
| **Hotels & Hospitality** | 4 | Family Vacation, Spotless and quiet, Friendly & welcoming | Formal, relaxed |
| **Salons & Spas** | 4 | Haircut & Styling, Exactly what I asked for, Clean & hygienic | Enthusiastic, personal |
| **Fitness & Gyms** | 4 | Weight Training, Clean equipment, Helpful trainers, Great energy | Energetic, motivated |
| **Healthcare & Clinics** | 4 | Routine Checkup, Clear explanation, Gentle care, Short wait | Professional, reassuring |
| **Retail & Boutiques** | 4 | In-store Shopping, Great selection, Helpful staff, Easy checkout | Friendly, concise |
| **Automotive & Repairs** | 4 | Scheduled Maintenance, Clear upfront estimate, Finished on time | Direct, trustworthy |
| **Professional Services** | 4 | Consultation, Project Implementation, Prompt & clear, Exceeded goals | Professional, detailed |

All questions adhere strictly to Google's anti-gating policies: neutral phrasing, non-leading chip choices, and no forced 5-star filtering.

---

## 📊 Full 7-Stage Conversion Funnel

The Business Analytics Engine (`src/pages/AnalyticsPage.tsx`) measures the complete customer journey with real-time drop-off rates:

```
[ 1. QR Scans ] ───────> 100%
      │
      ▼
[ 2. Sessions Started ] ──> 90% (Customer opened the page)
      │
      ▼
[ 3. Questions Answered ] ─> 78% (Customer answered experience prompts)
      │
      ▼
[ 4. Facts Confirmed ] ───> 73% (Customer validated bullet points)
      │
      ▼
[ 5. Reviews Drafted ] ───> 66% (AI drafted authentic text)
      │
      ▼
[ 6. Reviews Copied ] ────> 57% (Text copied to clipboard)
      │
      ▼
[ 7. Google Clicks ] ─────> 48% (Customer navigated to Google Reviews)
```

---

## 📱 Modern Typography & Mobile-First UI

ReviewFlow is built with modern geometric SaaS aesthetics inspired by top-tier modern landing pages:

* **Primary Font**: **Plus Jakarta Sans** (Google Fonts weights 400, 500, 600, 700, 800) with fallbacks to `Inter`, `system-ui`, `sans-serif`.
* **Global CSS Typography**: Configured in `src/index.css` and `tailwind.config.js` with `-webkit-font-smoothing: antialiased` and clean letter-spacing.
* **Mobile-First Responsive Design**: 100% responsive down to 320px screen width. Fluid tap targets (minimum 44px) for all chips and buttons.
* **High-Contrast Dark Mode & Accessibility**: Clean slate color palettes with rich indigo and violet brand accents.

---

## 🛡️ Security Hardening & Zero-Leakage Architecture

| Security Domain | Implementation Details | Verification Method |
|:---|:---|:---|
| **Google OAuth Secrets** | Client Secret & Refresh Tokens stored only on server; never in browser storage or client queries. | `google-business.test.ts` |
| **Gemini API Key** | `GEMINI_API_KEY` stored exclusively as a Supabase Secret; never bundled into client Vite bundle. | Audit PASS |
| **Google Review URL Validation** | Enforces HTTPS and authentic domains (`search.google.com`, `g.page`, `maps.google.com`). | `validation.test.ts` |
| **CSRF OAuth State** | Cryptographically generated UUID state token validated upon OAuth callback. | `google-business.test.ts` |
| **Prompt Injection Protection** | Sanitizes user answers, strips HTML tags, and redacts system prompt overrides. | `validation.test.ts` |
| **Database Row Level Security** | All tables (`businesses`, `google_oauth_connections`, `business_settings`, `review_questions`, `qr_campaigns`, `review_sessions`) enforce strict owner RLS. | Migration 000001, 000003 |
| **Customer Anonymity** | Customers write drafts without accounts, emails, cookies, or Google authentication. | Architecture Audit |

---

## ⚖️ Google Review Compliance & Ethical Guarantees

ReviewFlow is designed from the ground up to comply with **Google Maps User Contributed Content Policies**:

1. **Zero Review Gating**: Customers who express negative or neutral feedback are never intercepted, redirected, or prevented from posting on Google.
2. **Authentic First-Person Drafts**: Reviews are generated solely from customer-confirmed answers (*"I ordered the pasta and the staff was very friendly"*).
3. **Customer Controls the Text**: The customer explicitly reviews, edits, copies, and posts the text from their own personal Google account.
4. **No Incentives**: ReviewFlow does not support offering discounts, rewards, or gifts in exchange for reviews.

---

## 🏛️ System Architecture & Data Flow

```
┌────────────────────────────────────────────────────────────────────────┐
│                        REVIEWFLOW ARCHITECTURE                         │
├──────────────────────────────────┬─────────────────────────────────────┤
│  CUSTOMER EXPERIENCE (UNAUTH)    │     OWNER DASHBOARD (AUTH)          │
│                                  │                                     │
│  [ Customer Smartphone ]         │  [ Business Owner Desktop/Mobile ]  │
│             │                    │                 │                   │
│             ▼                    │                 ▼                   │
│  Scan QR Code Standee            │  Sign In / Continue with Google     │
│             │                    │                 │                   │
│             ▼                    │                 ▼                   │
│  Answer 3-5 Chips Prompts        │  Google OAuth 2.0 (business.manage) │
│             │                    │                 │                   │
│             ▼                    │                 ▼                   │
│  Confirm Facts & Draft Review    │  Discover Accounts & Locations      │
│             │                    │                 │                   │
│             ▼                    │                 ▼                   │
│  Supabase Edge: generate-review  │  Supabase Edge: google-business     │
│  (Gemini 2.5 Flash Synthesis)    │  (Server Token Exchange & Discovery)│
│             │                    │                 │                   │
│             ▼                    │                 ▼                   │
│  Copy & Open Google Review Link  │  Dashboard, Standee & Analytics     │
└──────────────────────────────────┴─────────────────────────────────────┘
```

---

## 🗄️ Database Schema, Migrations & RLS

ReviewFlow uses Supabase PostgreSQL with 3 dedicated database migrations located in `supabase/migrations/`:

### 1. `20260928000001_security_hardening_audit.sql`
* Core multi-tenant architecture with tables: `businesses`, `business_settings`, `review_questions`, `qr_campaigns`, `review_sessions`.
* Strict Row Level Security policies guaranteeing owners can only read and write their own records.
* Public customer read policies for active businesses and active review questions via unique `slug`.

### 2. `20260928000002_fix_rls_recursion.sql`
* Optimizes RLS subqueries to prevent PostgreSQL policy recursion under heavy traffic.

### 3. `20260928000003_google_business_profile.sql`
* Adds Google Business Profile linkage columns to `public.businesses`:
  * `google_account_resource_name`
  * `google_location_resource_name`
  * `google_place_id`
  * `google_connected_at`
  * `google_connection_status` (`CONNECTED`, `DISCONNECTED`, `REVOKED`, `EXPIRED`)
  * `google_last_synced_at`
* Creates composite unique index `uq_businesses_owner_google_location` for idempotent location imports.
* Creates `public.google_oauth_connections` table to store Google refresh tokens securely on the server with restricted client RLS.

---

## 🗂️ Detailed Project Directory Structure

```
ReviewFlow/
├── index.html                           # Root HTML with Google Fonts Plus Jakarta Sans
├── package.json                         # Dependencies & test scripts
├── vite.config.ts                       # Vite build configuration with chunk splitting
├── tsconfig.json                        # TypeScript configuration
├── tailwind.config.js                   # Tailwind theme with Plus Jakarta Sans
├── README.md                            # Comprehensive project documentation
├── src/
│   ├── main.tsx                         # React entry point
│   ├── App.tsx                          # Application router & layouts
│   ├── index.css                        # Global CSS & typography rules
│   ├── types/
│   │   └── index.ts                     # TypeScript domain models & interfaces
│   ├── context/
│   │   ├── AuthContext.tsx              # Supabase Auth + Google Business OAuth provider
│   │   └── BusinessContext.tsx          # Multi-location business state & methods
│   ├── lib/
│   │   ├── googleBusiness.ts            # OAuth state CSRF, API adapters, category mapping
│   │   ├── supabase.ts                  # Supabase client & local development fallback
│   │   ├── gemini.ts                    # Edge function client for review synthesis
│   │   └── validation.ts                # URL validation, text sanitization, UUID helpers
│   ├── data/
│   │   └── questionPresets.ts           # 8 Google-compliant industry question presets
│   ├── components/
│   │   ├── Navbar.tsx                   # Top navigation with location switcher
│   │   ├── Footer.tsx                   # Accessible footer
│   │   ├── ProtectedRoute.tsx           # Route guard for owner dashboard
│   │   ├── ErrorBoundary.tsx            # React error boundary
│   │   ├── QrCodeCard.tsx               # Standee card with SVG download and print
│   │   └── ConfigurationErrorScreen.tsx # Production missing-config guidance
│   └── pages/
│       ├── LandingPage.tsx              # Public marketing homepage
│       ├── AuthPage.tsx                 # Login, signup, and Google OAuth buttons
│       ├── GoogleOAuthCallbackPage.tsx  # OAuth redirect handler & CSRF verification
│       ├── OnboardingPage.tsx           # 5-step location discovery & standee creation
│       ├── DashboardPage.tsx            # Multi-location owner overview
│       ├── QrStudioPage.tsx             # Standee generator & campaign management
│       ├── QuestionBuilderPage.tsx      # Question prompt customization
│       ├── ReviewsPage.tsx              # Review sessions history & drafts
│       ├── AnalyticsPage.tsx            # 7-stage conversion funnel metrics
│       ├── SettingsPage.tsx             # Google connection status & AI tone settings
│       └── CustomerReviewPage.tsx       # 4-stage mobile customer review flow
├── supabase/
│   ├── migrations/
│   │   ├── 20260928000001_security_hardening_audit.sql
│   │   ├── 20260928000002_fix_rls_recursion.sql
│   │   └── 20260928000003_google_business_profile.sql
│   └── functions/
│       ├── generate-review/             # Gemini AI synthesis Edge Function
│       └── google-business/             # Google My Business API Edge Function
├── tests/
│   ├── validation.test.ts               # Security, URLs, sanitization, and presets tests
│   └── google-business.test.ts          # OAuth state, category mapper, and Place ID tests
└── android-legacy/                      # Native Android Kotlin companion project
```

---

## 🚀 Quickstart & Installation

### Prerequisites
* **Node.js**: v20 or v22+ (tested on Node v24)
* **npm**: v10+

### 1. Clone & Install
```bash
git clone https://github.com/arfat87/ReviewFlow.git
cd ReviewFlow
npm install
```

### 2. Environment Configuration
Create a `.env` file in the project root:
```env
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Optional: Enable Local Mock Fallback for offline development
VITE_ENABLE_LOCAL_DEV_FALLBACK=true
```

### 3. Run Development Server
```bash
npm run dev
```
Open your browser at `http://localhost:5173`.

---

## 🔑 Google Cloud Console & OAuth Configuration

To enable Google Business Profile authentication in production:

1. Visit the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project (e.g. `ReviewFlow-Production`).
3. Enable the following APIs in **APIs & Services → Library**:
   * **My Business Account Management API** (`mybusinessaccountmanagement.googleapis.com`)
   * **My Business Business Information API** (`mybusinessbusinessinformation.googleapis.com`)
   * **Google Places API (New)**
4. Configure the **OAuth Consent Screen**:
   * User Type: **External**
   * App name: **ReviewFlow**
   * Support email: `support@yourdomain.com`
   * Scopes: Add `https://www.googleapis.com/auth/business.manage`, `openid`, `email`, `profile`
5. Create **OAuth 2.0 Client ID**:
   * Application Type: **Web Application**
   * Authorized JavaScript Origins:
     * `http://localhost:5173` (development)
     * `https://your-domain.com` (production)
   * Authorized Redirect URIs:
     * `https://<your-supabase-project-id>.supabase.co/auth/v1/callback`
6. In your **Supabase Dashboard** (`Authentication → Providers → Google`):
   * Enable Google Provider.
   * Paste the **Client ID** and **Client Secret**.
   * Add Additional Scopes: `https://www.googleapis.com/auth/business.manage`.

---

## 📦 Supabase Cloud Deployment & Edge Functions

### 1. Apply Database Migrations
```bash
npx supabase db push
```

### 2. Deploy Edge Functions
```bash
# 1. Deploy the AI Review Generation Function
npx supabase functions deploy generate-review --no-verify-jwt

# 2. Deploy the Google Business Profile Function
npx supabase functions deploy google-business
```

### 3. Set Edge Function Secrets
```bash
# Set Google Gemini API Key for AI review synthesis
npx supabase secrets set GEMINI_API_KEY="your-google-gemini-api-key"

# Set Google OAuth Credentials for server-side token management
npx supabase secrets set GOOGLE_CLIENT_ID="your-google-client-id"
npx supabase secrets set GOOGLE_CLIENT_SECRET="your-google-client-secret"
```

---

## 🤖 Companion Android App (`android-legacy/`)

The repository includes a companion Native Android implementation written in Kotlin with Jetpack Compose located in `android-legacy/`:
* Uses Jetpack Compose, Material 3, and Kotlin Coroutines.
* Features a Native Customer Review flow that can run on Android point-of-sale tablets or dedicated customer counter kiosks.
* Uses the same serverless Supabase backend endpoints.

---

## 🧪 Automated Test Suite & Verification

ReviewFlow includes a native test suite run via Node.js with zero external test runner overhead:

```bash
npm test
```

### Test Coverage Summary:
```
▶ Google Business Profile OAuth & Integration Test Suite
  ✔ should use the official Google Business Profile management scope
  ✔ should generate a cryptographically prefixed OAuth state token
  ✔ should successfully verify valid CSRF OAuth state and clear it immediately (one-time use)
  ✔ should reject invalid, modified, or expired state tokens
  ✔ should construct a verified write-review URL for valid placeId
  ✔ should return safe default write-review URL when placeId is not provided
  ✔ should correctly map various Google dining categories to RESTAURANT
  ✔ should correctly map wellness categories to SALON
  ✔ should correctly map accommodation categories to HOTEL
  ✔ should correctly map shopping categories to RETAIL
  ✔ should correctly map fitness and wellness to GYM
  ✔ should correctly map healthcare categories to HEALTHCARE
  ✔ should correctly fallback unknown or empty categories to OTHER
  ✔ should ensure all mapped categories have corresponding question presets ready for onboarding
  ✔ should verify that Google refresh tokens are excluded from client models

▶ Security & Validation Test Suite
  ✔ should approve valid Google Review URLs
  ✔ should reject non-HTTPS URLs
  ✔ should reject phishing domains and subdomain spoofing
  ✔ should reject javascript:, data:, and empty strings
  ✔ should strip HTML tags
  ✔ should redact prompt injection attempts
  ✔ should enforce 500 max characters limit
  ✔ should strictly limit regenerations to 3 per session
  ✔ should validate RFC 4122 UUID strings accurately
  ✔ should generate valid RFC-compliant UUIDs
  ✔ should have 8 industry presets with 3 to 5 questions each
  ✔ should extract bullet points strictly from user input without hallucination

ℹ tests 27 | suites 13 | pass 27 | fail 0
```

### TypeScript Verification & Production Build
```bash
# Type check with zero compiler errors
npx tsc --noEmit

# Production Vite build
npm run build
```

---

## ❓ Troubleshooting & FAQ

#### Q: Do customers have to log in to leave a review?
**A:** Never. Customers scan your QR code and are taken directly to the review assistant. They answer 3–4 prompts, confirm their words, copy their draft, and paste it into Google. No sign-ups, no app downloads, no tracking.

#### Q: How does ReviewFlow discover my Google Business Profile locations?
**A:** When you click "Continue with Google Business Profile", Google prompts you to grant access to the `business.manage` scope. Our secure server-side Edge Function queries the Google Business Information API to fetch your verified locations, store codes, categories, and Place IDs.

#### Q: Where are Google OAuth tokens stored?
**A:** Google tokens are stored server-side in the `public.google_oauth_connections` table, protected by Supabase Row Level Security. They are never sent to client browsers, cookies, or localStorage.

#### Q: Can I run ReviewFlow without connecting Google?
**A:** Yes. The onboarding wizard includes a "Set up manually without Google" option where you can input your business name and Google Review link directly.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
ReviewFlow — *Turn real experiences into genuine reviews.*
