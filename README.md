# ReviewFlow 🌟 — Customer Review Writing Assistant & SaaS Platform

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
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Edge%20Functions-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Security](https://img.shields.io/badge/Security-Zero%20Client%20Secrets-brightgreen)](https://supabase.com/docs/guides/functions)
[![Tests](https://img.shields.io/badge/Tests-12%2F12%20Passing-success)](tests/validation.test.ts)
[![Mobile](https://img.shields.io/badge/Mobile-100%25%20Responsive-brightgreen)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📑 Table of Contents

1. [📖 Product Vision & Philosophy](#-product-vision--philosophy)
2. [🔄 The Core Customer Journey](#-the-core-customer-journey)
3. [✨ Core Features & Capabilities](#-core-features--capabilities)
4. [📝 7 Neutral Industry Question Presets](#-7-neutral-industry-question-presets)
5. [📊 Full 7-Stage Conversion Funnel](#-full-7-stage-conversion-funnel)
6. [📱 Modern Typography & Mobile-First UI](#-modern-typography--mobile-first-ui)
7. [🛡️ Security Hardening & Zero-Leakage Architecture](#️-security-hardening--zero-leakage-architecture)
8. [⚖️ Google Review Compliance & Ethical Guarantees](#️-google-review-compliance--ethical-guarantees)
9. [🏛️ System Architecture & Data Flow](#️-system-architecture--data-flow)
10. [🗄️ Database Schema, Migrations & RLS](#️-database-schema-migrations--rls)
11. [🗂️ Detailed Project Directory Structure](#️-detailed-project-directory-structure)
12. [🚀 Quickstart & Installation](#-quickstart--installation)
13. [📦 Supabase Cloud Deployment & Edge Functions](#-supabase-cloud-deployment--edge-functions)
14. [🤖 Companion Android App (`android-legacy/`)](#-companion-android-app-android-legacy)
15. [🧪 Automated Test Suite & Verification](#-automated-test-suite--verification)
16. [❓ Troubleshooting & FAQ](#-troubleshooting--faq)
17. [📄 License](#-license)

---

## 📖 Product Vision & Philosophy

### Why ReviewFlow?
Every business experiences this reality: hundreds of satisfied customers walk through their doors every week, yet fewer than 2% take the time to post a Google Review.

When asked why, customers say:
* **Blank-Screen Paralysis**: *"I want to give 5 stars, but I never know what to write."*
* **Time Pressure**: Typing out multiple sentences on a smartphone keyboard while exiting a store feels cumbersome.
* **Procrastination**: *"I'll write it when I get home"* — within 30 minutes, the moment is lost.

### What ReviewFlow Is
ReviewFlow is a **Customer Review Writing Assistant**. It provides a frictionless, transparent bridge between real experiences and genuine Google Reviews:
* It **never** fabricates fake reviews.
* It **never** auto-submits to Google.
* It **never** gates, filters, or blocks negative or neutral feedback.
* It guides real customers to confirm their experience and provides an editable first-person draft they post themselves.

---

## 🔄 The Core Customer Journey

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

4. **Stage 4 — Review & Post (`COMPLETED`):**
   * Primary CTA: **"Copy & Open Google Reviews"**.
   * Review text is copied to clipboard and the business's official verified Google Review URL opens in a new tab.
   * Post-click guidance modal:
     > *"Google Reviews opened. Paste your review and submit it yourself."*
     > 1. Long-press or right-click to **Paste** your review.
     > 2. Select your honest star rating.
     > 3. Tap **Post**!

---

## ✨ Core Features & Capabilities

### 🏢 1. Multi-Tenant Business Management
* Manage multiple business locations, branches, or distinct brands under a single account.
* Configure business name, category, website, phone, address, and dedicated Google Review URLs per branch.
* Fast tenant switcher pill in the navigation header.

### 🎯 2. Dynamic QR Studio & Printable Standees
* Vector SVG and high-resolution PNG QR code generation with live preview.
* Direct URL links with campaign attribution routing:
  * `/review/:slug` and `/r/:slug` (direct store link)
  * `/review/:slug/:campaign` and `/r/:slug/:campaign` (touchpoint-specific tracking)
* 4 pre-formatted, print-ready physical display templates:
  * **Dining Table Standee**: Foldable tent-card layout for restaurant and cafe tables.
  * **Checkout Counter Card**: Eye-level cards for billing counters and reception desks.
  * **Bill Folder Insert**: Compact cards for checkbooks and payment receipts.
  * **Takeaway & Delivery Sticker**: Packaging seal tags for takeout bags and shipping boxes.

### 📝 3. Questionnaire Builder & Length Optimization
* Create and edit custom chip and open-text questions.
* Toggle mandatory vs. optional questions, reorder display order, and enable/disable questions.
* **Questionnaire Length Advisor**:
  * Displays an active question counter badge.
  * If active questions > 5, displays an alert warning: *"We recommend 3–5 questions to prevent drop-off. Longer questionnaires reduce completion rates."*
  * If active questions < 2, suggests adding details to ensure authentic AI drafts.

---

## 📝 7 Neutral Industry Question Presets

ReviewFlow includes 7 one-click industry question templates defined in [`src/data/questionPresets.ts`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/src/data/questionPresets.ts). Every preset is crafted with completely neutral phrasing and balanced options (positive, neutral, and critical) to prevent review gating:

| Category | Category Label | Questions Included | Sample Balanced Options |
| :--- | :--- | :---: | :--- |
| `RESTAURANT` | **Restaurants & Dining** | 5 | Delicious & flavorful, Fresh and hot, Nicely balanced, Average taste, Too spicy, Room for improvement |
| `HOTEL` | **Hotels & Hospitality** | 4 | Spotless and quiet, Very comfortable bed, Adequate & neat, Minor maintenance issue, Took some time |
| `SALON` | **Salons & Spas** | 4 | Loved the outcome, Exactly what I requested, Skillful styling, Satisfactory look, Expected slight difference |
| `GYM` | **Gyms & Fitness** | 4 | Top-tier modern machines, Well maintained weights, Adequate equipment, Some machines need upkeep |
| `HEALTHCARE` | **Clinics & Healthcare** | 4 | Thorough explanation, Gentle and reassuring, Clear treatment plan, Direct & clinical, Moderate wait time |
| `RETAIL` | **Retail & Boutiques** | 4 | Curated high quality, Unique collection, Fair pricing, Decent selection, Higher price point |
| `AUTOMOTIVE` | **Automotive & Repair** | 4 | Finished on schedule, Returned clean and ready, Honest recommendations, Slight delay during parts arrival |

---

## 📊 Full 7-Stage Conversion Funnel

The analytics dashboard in [`src/pages/AnalyticsPage.tsx`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/src/pages/AnalyticsPage.tsx) provides transparent, unmanipulated telemetry tracking each step of the customer journey:

$$\text{1. QR Scans} \longrightarrow \text{2. Sessions} \longrightarrow \text{3. Questions Done} \longrightarrow \text{4. Facts Confirmed} \longrightarrow \text{5. Drafts Made} \longrightarrow \text{6. Reviews Copied} \longrightarrow \text{7. Google Clicks}$$

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               7-STAGE CONVERSION FUNNEL                                │
├──────────────┬──────────────┬──────────────┬──────────────┬──────────────┬─────────────┤
│ 1. Scans     │ 2. Sessions  │ 3. Questions │ 4. Facts     │ 5. Drafts    │ 6. Copied   │ 7. Google Clicks
│ 100% Top     │ Started      │ Completed    │ Confirmed    │ Generated    │ to Clipbrd  │ End-to-End
└──────────────┴──────────────┴──────────────┴──────────────┴──────────────┴─────────────┘
```

### Funnel Metrics & KPIs:
1. **QR Scans**: Total physical scans recorded across all touchpoints.
2. **Sessions Started**: Number of customers who loaded the questionnaire.
3. **Questions Completed**: Customers who answered all required questions and clicked to review.
4. **Facts Confirmed**: Customers who verified their experience bullet points on the confirmation screen.
5. **Drafts Generated**: Number of AI review drafts successfully synthesized.
6. **Reviews Copied**: Customers who copied their review draft to clipboard.
7. **Google Clicks**: Customers who clicked through to the official Google Review page (End-to-End conversion).
8. **Touchpoint Comparison Table**: Compares scan volumes and conversion efficiency between tables, registers, and delivery stickers.
9. **Honest Empty State**: When zero scans are recorded, displays transparent guidance without mock inflation.

---

## 📱 Modern Typography & Mobile-First UI

ReviewFlow is styled using the geometric modern sans-serif font **Plus Jakarta Sans** with clean fallbacks:

```css
font-family: 'Plus Jakarta Sans', Inter, system-ui, -apple-system, sans-serif;
```

* **Weights Loaded**: `400 (Regular)`, `500 (Medium)`, `600 (Semi-Bold)`, `700 (Bold)`, and `800 (Extra-Bold)`.
* **Headings**: Styled with negative letter-spacing (`tracking-tight` / `-0.025em`) for modern SaaS aesthetics.
* **Body Text**: Clean font smoothing (`-webkit-font-smoothing: antialiased`) for optimal legibility on mobile screens.
* **Responsive Breakpoints**:
  * `< 380px (xs)`: Compact badges, wrapped button groups, scroll-safe modals.
  * `380px–640px`: Fixed native-like bottom navigation, 44px+ touch targets.
  * `640px–1024px`: Tablet drawer menus and fluid KPI grids.
  * `1024px+`: Desktop sidebar, side-by-side standee layout, full conversion analytics.

---

## 🛡️ Security Hardening & Zero-Leakage Architecture

ReviewFlow follows strict security best practices:

### 1. Zero Client Exposure of AI Secrets (CWE-200)
* `GEMINI_API_KEY` is **never** bundled in frontend code or client `.env` files.
* Review synthesis is handled by a server-side Supabase Edge Function (`/functions/v1/generate-review`).
* The Edge Function reads the API key securely from `Deno.env.get('GEMINI_API_KEY')` in the Supabase secret vault.

### 2. Google Review URL Validation & Anti-Phishing (CWE-601)
* Validated with `validateGoogleReviewUrl()` in [`src/lib/validation.ts`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/src/lib/validation.ts).
* Requires the `https://` protocol and validates against an authentic Google domain whitelist:
  * `search.google.com`
  * `maps.google.com`
  * `g.page`
  * `goo.gl`
  * `google.com`
* Rejects `http://`, `javascript:`, `data:`, and subdomain spoofing attempts (e.g. `google.com.attacker.com`).

### 3. Prompt Injection Defense & Sanitization (CWE-79, CWE-1427)
* Customer answers pass through `sanitizeCustomerInput()`:
  * Strips HTML tags (`<script>`, `<b>`, `<img>`, etc.).
  * Redacts injection phrases (`ignore previous instructions`, `as an ai language model`, `system prompt`, `override rules`).
  * Enforces a strict 500-character input cap per answer to prevent token-stuffing attacks.
* The Edge Function isolates customer answers inside `<customer_facts>` delimiters with explicit non-instructional constraints.

### 4. Regeneration Limits & Throttling
* Enforces a hard limit of **3 regenerations per session** (`MAX_REGENERATIONS_PER_SESSION = 3`).
* Prevents token-drain abuse while giving customers ample room to adjust tone and length.

### 5. UUID Schema Integrity
* Generates and validates RFC 4122 v4 UUIDs via `generateSecureUuid()` and `isValidUuid()`.
* Human-readable campaign tags (e.g. `TABLE-ALL`) are resolved to valid database UUIDs before upserting.

---

## ⚖️ Google Review Compliance & Ethical Guarantees

ReviewFlow is architected in full compliance with **Google Business Profile Policies** and **FTC 16 CFR Part 255 Guidelines**:

| Principle | Guarantee | Implementation |
| :--- | :--- | :--- |
| **No Auto-Posting** | Reviews are never posted automatically. | The customer must copy the draft and manually submit it on Google. |
| **Zero Hallucinations** | Reviews contain only customer-confirmed facts. | Prompt boundaries prohibit inventing dishes, staff names, or experiences. |
| **No Review Gating** | Negative feedback is never blocked or redirected. | All feedback (critical, neutral, or positive) leads to the Google Review URL. |
| **Critique Preservation** | Honest critiques are preserved. | If a customer notes slow service or cold food, the AI reflects it accurately. |
| **Full Customer Control** | Customer is the author of record. | The review draft is fully editable in an interactive textarea before posting. |
| **Zero Customer PII** | No customer surveillance. | Customers are never asked for email, phone number, name, or login credentials. |

---

## 🏛️ System Architecture & Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer Phone
    participant Web as ReviewFlow App
    participant Edge as Supabase Edge Function
    participant Gemini as Google Gemini Flash
    participant DB as Supabase PostgreSQL
    actor Google as Official Google Maps

    Customer->>Web: 1. Scans QR (/r/biz-slug/counter)
    Web->>DB: Fetch business profile & active questions
    Web->>DB: Log scan event (deduplicated by session ID)
    Web-->>Customer: Render questions with quick-tap chips
    Customer->>Web: 2. Taps answers (dishes, quality, service)
    Customer->>Web: Taps "Check Your Experience"
    Web-->>Customer: 3. Displays Fact Confirmation bullet list
    Customer->>Web: Taps "Looks Correct — Draft My Review"
    Web->>Edge: POST /generate-review (sanitized answers, tone, rewriteStyle)
    Edge->>Gemini: Synthesize first-person draft within <customer_facts>
    Gemini-->>Edge: Return structured JSON (reviewText, sentiment, confidence)
    Edge-->>Web: Return verified review draft
    Web->>DB: Upsert review_sessions (status: 'GENERATED')
    Web-->>Customer: 4. Displays editable draft & 5 rewrite options
    Customer->>Web: 5. (Optional) Taps rewrite / edits textarea
    Customer->>Web: 6. Taps "Copy & Open Google Reviews"
    Web->>Customer: Copies review text to clipboard
    Web->>DB: Update review_sessions (status: 'COPIED')
    Web->>Google: Opens verified Google Review destination in new tab
    Customer->>Google: 7. Pastes review into Google dialog & submits
```

---

## 🗄️ Database Schema, Migrations & RLS

### Migrations
1. [`20260928000001_init.sql`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/supabase/migrations/20260928000001_init.sql): Initial schema, cascading foreign keys, composite indexes, and Row-Level Security policies.
2. [`20260928000002_reviewflow_funnel.sql`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/supabase/migrations/20260928000002_reviewflow_funnel.sql): Adds `facts_confirmed`, tracking timestamps (`facts_confirmed_at`, `draft_generated_at`, `copied_at`, `google_clicked_at`), campaign counters, updated stored procedure, and lifecycle RLS policies.

### Database Tables & Security Policies

| Table Name | Description | RLS Policy Details |
| :--- | :--- | :--- |
| `businesses` | Tenant profile: name, category, slug, Google Review URL | `SELECT`: Public for active businesses; Owner manages own records via `auth.uid() = owner_id`. |
| `business_settings` | Tenant preferences: default tone, language, review length | `SELECT`: Public for active businesses; `UPDATE`: Restricted to authenticated business owner. |
| `review_questions` | Dynamic questionnaires: question text, type, options JSON | `SELECT`: Public for active questions; `ALL`: Restricted to business owner. |
| `qr_campaigns` | Physical QR placements (`table-1`, `counter`, `bill`) | `SELECT`: Public for active campaigns (`is_active = TRUE`); Owner has full management access. |
| `review_sessions` | Anonymous customer interaction records & status lifecycle | `INSERT`: Public with valid `business_id`; `UPDATE`: Allowed for active statuses (`STARTED`, `QUESTIONS_COMPLETED`, `FACTS_CONFIRMED`, `GENERATED`, `COPIED`); `SELECT`: Owner only. |
| `review_responses` | Answers to individual questions for auditing | `INSERT`: Public with valid `session_id`; `SELECT`: Owner only. |
| `qr_scans` | Access log with session deduplication | `INSERT`: Public with valid `business_id`; `SELECT`: Owner only. |
| `audit_logs` | Administrative changes audit trail | `INSERT`: Restricted to authenticated users (`auth.uid() IS NOT NULL`); `SELECT`: Owner only. |
| `analytics_events` | Granular funnel event telemetry | `INSERT`: Public with valid `business_id`; `SELECT`: Owner only. |

---

## 🗂️ Detailed Project Directory Structure

```text
review-assistant/
├── README.md                            # Comprehensive project documentation
├── package.json                         # Dependencies, build scripts & test commands
├── vite.config.ts                       # Bundler config & manual chunk splitting
├── tailwind.config.js                   # Tailwind theme & Plus Jakarta Sans font family
├── tsconfig.json                        # TypeScript strict compiler options
├── tsconfig.app.json                    # Application TypeScript config
├── tsconfig.node.json                   # Node tools TypeScript config
├── postcss.config.js                    # PostCSS plugins (Autoprefixer, Tailwind)
├── index.html                           # Single-page application entry HTML with Google Fonts
├── .env.example                         # Environment variables template
├── metadata.json                        # App manifest & capabilities
│
├── src/                                 # Web SaaS Frontend Codebase
│   ├── main.tsx                         # React 19 root mounting
│   ├── App.tsx                          # App routing, responsive layout & fail-safe guard
│   ├── index.css                        # Plus Jakarta Sans global typography & utilities
│   ├── types/
│   │   └── index.ts                     # Domain TypeScript interfaces & type definitions
│   ├── data/
│   │   └── questionPresets.ts           # 7 neutral, balanced industry question presets
│   ├── lib/
│   │   ├── validation.ts                # Security utilities (URL validation, input sanitization, UUIDs)
│   │   ├── supabase.ts                  # Supabase client, production detection & localStore
│   │   └── gemini.ts                    # Edge Function invocation & review synthesis caller
│   ├── context/
│   │   ├── AuthContext.tsx              # Supabase Auth provider & session coordinator
│   │   └── BusinessContext.tsx          # Multi-tenant business state & Supabase CRUD
│   ├── components/
│   │   ├── Navbar.tsx                   # Responsive top navbar & mobile bottom navigation
│   │   ├── Footer.tsx                   # Ethical compliance footer & legal notices
│   │   ├── QrCodeCard.tsx               # Printable standee component & vector QR generator
│   │   ├── ProtectedRoute.tsx           # Route authorization guard for tenant routes
│   │   ├── ErrorBoundary.tsx            # React crash boundary
│   │   └── ConfigurationErrorScreen.tsx # Production fail-safe when Supabase is missing
│   └── pages/
│       ├── LandingPage.tsx              # Public homepage with interactive demo & hero
│       ├── DashboardPage.tsx            # Multi-tenant overview, KPI tiles & active campaigns
│       ├── QrStudioPage.tsx             # Vector QR generator & printable standee layouts
│       ├── QuestionBuilderPage.tsx      # Questionnaire editor with 7 industry presets & warnings
│       ├── ReviewsPage.tsx              # Review session history & keyword search
│       ├── AnalyticsPage.tsx            # 7-stage conversion funnel & placement table
│       ├── SettingsPage.tsx             # Brand settings & Google URL configuration
│       ├── AuthPage.tsx                 # Owner login, registration & password reset
│       └── CustomerReviewPage.tsx       # 4-stage customer review journey (/review/:slug)
│
├── tests/                               # Automated Test Suites
│   └── validation.test.ts               # Unit tests (URL security, sanitization, presets, facts)
│
├── supabase/                            # Supabase Backend Infrastructure
│   ├── migrations/
│   │   ├── 20260928000001_init.sql      # Schema, cascading FKs, composite indexes & RLS
│   │   └── 20260928000002_reviewflow_funnel.sql # Funnel telemetry columns & updated RLS
│   └── functions/
│       ├── generate-review/             # Deno Edge Function for Gemini API synthesis
│       │   └── index.ts
│       └── track-analytics/             # Deno Edge Function for analytics ingestion
│           └── index.ts
│
└── android-legacy/                      # Isolated Native Android Companion Prototype
    ├── build.gradle.kts                 # Android Gradle build configuration
    ├── settings.gradle.kts              # Android Gradle settings
    ├── gradle.properties                # JVM & AndroidX memory options
    ├── gradle/                          # Gradle wrapper & version catalogs
    └── app/                             # Native Android Jetpack Compose source tree
```

---

## 🚀 Quickstart & Installation

### Prerequisites
* **Node.js**: `v18.x`, `v20.x`, or `v22+` (Node 22+ recommended for native `--test`)
* **npm**: `v9.x` or `v10+`
* **Git** installed on your workstation

---

### 1. Clone the Repository & Install Dependencies
```bash
git clone https://github.com/arfat87/ReviewFlow.git
cd ReviewFlow
npm install
```

---

### 2. Configure Environment Variables
Copy `.env.example` to create your local `.env`:
```bash
cp .env.example .env
```

Populate your `.env` configuration:
```env
# Supabase Configuration (Required for Production)
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# Development Options
# Set to 'true' to allow local mock storage when running offline in dev mode.
VITE_ENABLE_LOCAL_DEV_FALLBACK=true
```

> [!IMPORTANT]
> **Zero Client Secrets**: Do **not** place `GEMINI_API_KEY` in `.env`. The Gemini API key belongs strictly inside Supabase Edge Function secrets to prevent browser leakage.

---

### 3. Run Development Server
```bash
npm run dev
```
Open your browser and navigate to:
```
http://localhost:3000
```

---

### 4. Run Automated Test Suite
```bash
npm test
```
All 12 automated tests verify:
* Google Review URL HTTPS and domain whitelist enforcement
* Blocking of `javascript:`, `data:`, and spoofed phishing domains
* HTML tag stripping and prompt-injection phrase redaction
* Enforced 500-character input caps
* Enforced 3-regeneration session limits
* RFC 4122 UUID validation and secure generation
* Presence of all 7 industry question presets with 3–5 neutral questions
* Zero-hallucination fact extraction from customer answers

---

### 5. Build for Production
```bash
npm run build
```
Optimized assets are written to `dist/` with chunk splitting.

---

## 📦 Supabase Cloud Deployment & Edge Functions

Follow these steps to deploy the production backend:

### Step 1: Create a Supabase Project
1. Log in to [Supabase](https://supabase.com/).
2. Click **New Project**, choose your organization, and select your preferred region.

### Step 2: Run the Database Migrations
1. Open the **SQL Editor** in your Supabase dashboard.
2. Run [`supabase/migrations/20260928000001_init.sql`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/supabase/migrations/20260928000001_init.sql).
3. Run [`supabase/migrations/20260928000002_reviewflow_funnel.sql`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/supabase/migrations/20260928000002_reviewflow_funnel.sql).

### Step 3: Deploy Edge Functions
```bash
supabase login
supabase link --project-ref your-project-id

supabase functions deploy generate-review
supabase functions deploy track-analytics
```

### Step 4: Set the Gemini Secret
```bash
supabase secrets set GEMINI_API_KEY=AIzaSyYourActualGeminiKeyHere
```

---

## 🤖 Companion Android App (`android-legacy/`)

The repository includes a companion Android application located in [`android-legacy/`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/android-legacy/). It serves as an in-store tablet kiosk prototype.

* **Tablet Kiosk Mode**: Place an Android tablet at checkout for customers who prefer to review on a dedicated store screen.
* **Room Database**: Offline local storage with SQLite entities mirroring the Supabase schema.
* **Direct Intent Launch**: Uses native Android intents to open the official Google Maps app review dialog directly.

---

## 🧪 Automated Test Suite & Verification

```bash
# 1. Run automated test suite
npm test

# 2. Run strict TypeScript compiler verification without emitting files
npx tsc --noEmit

# 3. Compile and bundle for production
npm run build
```

### Verified Test Output:
```text
▶ Security & Validation Test Suite
  ▶ validateGoogleReviewUrl
    ✔ should approve valid Google Review URLs (1.15ms)
    ✔ should reject non-HTTPS URLs (0.26ms)
    ✔ should reject phishing domains and subdomain spoofing (0.31ms)
    ✔ should reject javascript:, data:, and empty strings (0.16ms)
  ✔ validateGoogleReviewUrl (3.11ms)
  ▶ sanitizeCustomerInput
    ✔ should strip HTML tags (1.52ms)
    ✔ should redact prompt injection attempts (0.33ms)
    ✔ should enforce 500 max characters limit (0.13ms)
  ✔ sanitizeCustomerInput (2.22ms)
  ▶ Session Constraints
    ✔ should strictly limit regenerations to 3 per session (0.20ms)
  ✔ Session Constraints (0.34ms)
  ▶ UUID Integrity
    ✔ should validate RFC 4122 UUID strings accurately (0.37ms)
    ✔ should generate valid RFC-compliant UUIDs (2.41ms)
  ✔ UUID Integrity (2.89ms)
  ▶ Industry Question Presets & Neutrality
    ✔ should have 7 industry presets with 3 to 5 questions each (3.87ms)
  ✔ Industry Question Presets & Neutrality (4.01ms)
  ▶ Fact Extraction & Confirmation Integrity
    ✔ should extract bullet points strictly from user input without hallucination (0.34ms)
  ✔ Fact Extraction & Confirmation Integrity (0.44ms)
✔ Security & Validation Test Suite (14.53ms)
ℹ tests 12, suites 7, pass 12, fail 0
```

---

## ❓ Troubleshooting & FAQ

#### Q: How do I find my Google Review URL?
1. Open Google Search and search for your business name.
2. Under your Business Profile manager, click **Ask for reviews**.
3. Copy the short link provided (e.g. `https://g.page/r/.../review` or `https://search.google.com/local/writereview?placeid=...`).
4. Paste it into **Settings** in ReviewFlow. The system will automatically validate the link.

#### Q: How does ReviewFlow ensure zero hallucinated reviews?
ReviewFlow introduces a mandatory **Fact Confirmation screen** (`CONFIRM_FACTS`). Customers see a bullet list of only the answers they provided. Gemini synthesis occurs strictly within `<customer_facts>` delimiters with explicit instructions forbidding the addition of unmentioned items, staff names, or feelings.

#### Q: Why are regenerations capped at 3 per session?
To protect businesses against automated token draining while providing customers plenty of flexibility to tweak tone, length, or phrasing. Customers also have full freedom to edit the text directly in the review box.

#### Q: Can I run ReviewFlow offline in local development?
Yes! In local development (`npm run dev`), ReviewFlow includes an offline simulator (`localStore`) with pre-seeded demo businesses. Ensure `VITE_ENABLE_LOCAL_DEV_FALLBACK=true` in your `.env`.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
