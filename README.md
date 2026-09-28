# ReviewFlow AI 🌟 — Smart Google Review Assistant & Multi-Tenant SaaS Platform

> **Turn authentic customer experiences into genuine, high-converting Google Reviews in 30 seconds — ethically, securely, across every device form factor, and with human oversight.**

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20RLS-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Edge%20Functions-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Security](https://img.shields.io/badge/Security-Zero%20Client%20Secrets-brightgreen)](https://supabase.com/docs/guides/functions)
[![Tests](https://img.shields.io/badge/Tests-10%2F10%20Passing-success)](tests/validation.test.ts)
[![Responsive](https://img.shields.io/badge/Mobile-100%25%20Responsive-brightgreen)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📑 Table of Contents

1. [📖 Problem & Product Overview](#-problem--product-overview)
2. [✨ Core Features & Capabilities](#-core-features--capabilities)
3. [📱 Mobile-First Responsive Architecture](#-mobile-first-responsive-architecture)
4. [🛡️ Production Security & Hardening Safeguards](#️-production-security--hardening-safeguards)
5. [⚖️ Ethical Review Guarantee & Regulatory Compliance](#️-ethical-review-guarantee--regulatory-compliance)
6. [🏛️ System Architecture & Data Flow](#️-system-architecture--data-flow)
7. [🗄️ Database Schema & Row-Level Security (RLS)](#️-database-schema--row-level-security-rls)
8. [🗂️ Detailed Project Directory Structure](#️-detailed-project-directory-structure)
9. [🚀 Step-by-Step Installation & Setup](#-step-by-step-installation--setup)
10. [📦 Supabase Cloud Deployment & Edge Functions](#-supabase-cloud-deployment--edge-functions)
11. [🤖 Companion Android App (`android-legacy/`)](#-companion-android-app-android-legacy)
12. [🧪 Verification, Typechecking & Testing](#-verification-typechecking--testing)
13. [❓ Troubleshooting & FAQ](#-troubleshooting--faq)
14. [📄 License](#-license)

---

## 📖 Problem & Product Overview

### The Friction in Local Business Reviews
Every business owner knows the challenge: hundreds of happy customers leave the store every week, yet only a tiny fraction ever leave a Google Review. When asked why, customers cite:
* **Blank-Page Paralysis**: Staring at an empty text box on Google Maps without knowing how to start.
* **Time & Effort**: Typing paragraphs on mobile keyboards feels tedious.
* **Procrastination**: *"I'll post it when I get home"* — and within an hour, they forget completely.

### The Solution: ReviewFlow AI
**ReviewFlow AI** turns customer sentiment into polished, authentic reviews in under 30 seconds:

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  1. Instant QR  │ ────> │ 2. Tap Answers  │ ────> │ 3. AI Synthesis │ ────> │ 4. 1-Tap Google │
│   Scan on Phone │       │  (15-20 Seconds)│       │  (Gemini Flash) │       │   Copy & Review │
└─────────────────┘       └─────────────────┘       └─────────────────┘       └─────────────────┘
```

1. **Zero-Friction QR Entry**: The customer scans a branded counter card, table standee, or bill receipt. No app download, registration, or login required.
2. **Interactive Chips**: The customer taps 3–4 quick answers tailored to the business (e.g. food ordered, service friendliness, atmosphere).
3. **AI Review Draft**: Google Gemini Flash (via secure Supabase Edge Function) creates a natural, first-person review reflecting their real answers.
4. **Human In The Loop**: The customer edits freely, tweaks the tone or language, taps **"Copy & Open Google Reviews"**, and pastes the review directly into the official Google Business review dialog.

---

## ✨ Core Features & Capabilities

### 🏢 1. Multi-Tenant Business Management
* Manage multiple business locations, branches, or distinct brands under a single administrative account.
* Configure business name, category, website, phone, address, and dedicated Google Review URLs per branch.
* Fast tenant switcher in the global navigation bar.

### 🎯 2. Dynamic QR Studio & Printable Standees
* Real-time vector QR code generator with live preview.
* Direct URL links with attribution routing:
  * `/review/:slug` and `/r/:slug` (direct store scan)
  * `/review/:slug/:campaign` and `/r/:slug/:campaign` (placement-specific tracking)
* 4 pre-formatted, print-ready physical display templates:
  * **Dining Table Standee**: Tent-card layout for restaurant and cafe tables.
  * **Checkout Counter Card**: Eye-level cards for billing counters and reception desks.
  * **Bill Folder Insert**: Compact card to tuck inside checkbooks and payment receipts.
  * **Takeaway & Delivery Sticker**: Packaging seal tags for takeout bags and shipping boxes.
* One-click download as PNG or vector SVG, plus formatted browser print layouts.

### 📝 3. Dynamic Question Builder & Industry Presets
* Dynamic questionnaire engine supporting 3 question types:
  * **Multiple Choice Chips**: Tap multiple items (e.g. *Crispy Pizza*, *Fast Service*, *Cozy Seating*).
  * **Single Choice Options**: Experience ratings (*Outstanding*, *Good*, *Fair*, *Needs Improvement*).
  * **Open Text Input**: Specific dish names, staff shout-outs, or custom notes.
* Drag-and-drop reordering, required/optional toggles, and instant preview.
* 1-click industry starter templates:
  * *Restaurants & Cafes*
  * *Hotels & Hospitality*
  * *Salons, Spas & Wellness*
  * *Gyms & Fitness Centers*
  * *Healthcare & Dental Clinics*
  * *Retail Boutiques & Stores*
  * *Automotive & Repair Shops*

### 📊 4. True Funnel Analytics & Placement Intelligence
* Authentic, unmanipulated funnel metrics tracking the end-to-end customer journey:
  $$\text{QR Scans} \longrightarrow \text{Sessions Started} \longrightarrow \text{Drafts Generated} \longrightarrow \text{Reviews Copied} \longrightarrow \text{Google Clicks}$$
* Key Performance Indicators (KPIs):
  * **Scans**: Total top-of-funnel physical scans.
  * **Engagement Rate**: $\%$ of scans that begin answering questions.
  * **Completion Rate**: $\%$ of sessions that complete question answering.
  * **Copy Rate**: $\%$ of generated reviews copied to clipboard.
  * **End-to-End Conversion**: Ratio of Google Review dialog clicks to initial QR scans.
* **Touchpoint Comparison Table**: Compare scan volumes and conversion efficiency between different locations (e.g., Table 1 vs. Table 4 vs. Counter vs. Takeaway sticker).

### 🌐 5. Multilingual & Tone Customization
* **Languages Supported**: English, Hinglish (Hindi written in Latin script), Hindi (हिंदी), Bengali (বাংলা), Spanish (Español), French (Français), Arabic (العربية).
* **Tone Presets**: *Natural & Genuine*, *Casual & Friendly*, *Polite & Formal*, *Enthusiastic*, *Detailed*.
* **Length Controls**: *Short* (1–2 sentences), *Medium* (2–4 sentences), *Detailed* (4–6 sentences).

### 🔍 6. Review Sessions Feed & Audit Trail
* Historical review session log showing status (`STARTED`, `GENERATED`, `COPIED`, `COMPLETED`).
* Filter by campaign tag, sentiment, language, or search by drafted keywords.
* Full transparency: inspect customer answers and the exact facts used in synthesis.

---

## 📱 Mobile-First Responsive Architecture

ReviewFlow AI is engineered from the ground up for seamless operation across every device width:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          RESPONSIVE BREAKPOINTS MATRIX                      │
├───────────────────┬─────────────────────┬───────────────────────────────────┤
│ Device Width      │ Target Devices      │ Responsive Layout Adaptations     │
├───────────────────┼─────────────────────┼───────────────────────────────────┤
│ < 380px (xs)      │ iPhone SE, Galaxy A │ Wrapped buttons, condensed badges,│
│                   │ Small Androids      │ scroll-safe modals, 1-col grids   │
├───────────────────┼─────────────────────┼───────────────────────────────────┤
│ 380px - 640px     │ Modern Smartphones  │ Fixed native-like bottom nav bar, │
│                   │ (iPhone 14/15, S24) │ 40px touch targets, full-width CTA│
├───────────────────┼─────────────────────┼───────────────────────────────────┤
│ 640px - 1024px    │ iPads, Android Tabs │ Slide-down drawer menu, 3-column  │
│ (sm to md)        │ Foldables           │ KPI grids, touch-scrolling tables │
├───────────────────┼─────────────────────┼───────────────────────────────────┤
│ 1024px+ (lg/xl)   │ Laptops, Desktops   │ Top navigation bar, side-by-side  │
│                   │ Workstations        │ standee preview, full analytics   │
└───────────────────┴─────────────────────┴───────────────────────────────────┘
```

* **Zero Horizontal Scroll**: All containers use fluid flexbox/grid layouts with `.no-scrollbar` scroll wrappers for data tables.
* **Touch-Optimized**: Chip selections, checkboxes, and buttons conform to minimum 40px–48px touch target guidelines.
* **Fixed Bottom Navigation**: Mobile users experience a native app feel with quick tabs for Dashboard, QR Studio, Questions, Reviews, and Analytics.

---

## 🛡️ Production Security & Hardening Safeguards

The platform incorporates comprehensive defense-in-depth security measures:

### 1. Zero Browser Exposure of AI Secrets (CWE-200)
- **Architecture**: `GEMINI_API_KEY` is **never** accessible to the client or embedded in client `.env` files.
- **Implementation**: The browser invokes the Supabase Edge Function (`/functions/v1/generate-review`) via Supabase Auth/Anon client. The Edge Function accesses `Deno.env.get('GEMINI_API_KEY')` stored securely in the Supabase server-side vault.

### 2. Google Review URL Validation & Anti-Phishing (CWE-601)
- Built with `validateGoogleReviewUrl()` in [`src/lib/validation.ts`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/src/lib/validation.ts).
- Enforces strict HTTPS protocol and validates against an authentic Google hostname whitelist:
  - `search.google.com`
  - `maps.google.com`
  - `g.page`
  - `goo.gl`
  - `google.com`
- Rejects `http://`, `javascript:`, `data:`, and spoofed domains (e.g. `google.com.phishing.attacker.com`).
- Enforced at both the administrative settings configuration step and at the customer click-to-review step.

### 3. Prompt Injection Defense & Input Sanitization (CWE-79, CWE-1427)
- Customer text answers pass through `sanitizeCustomerInput()`:
  - Strips HTML tags (`<script>`, `<b>`, `<img>`, etc.).
  - Redacts prompt override phrases (`ignore previous instructions`, `as an ai language model`, `system prompt`, `override rules`, `jailbreak`).
  - Caps answers at a strict 500-character limit to prevent token-stuffing attacks.
- In the Supabase Edge Function, facts are isolated inside `<customer_facts>` delimiters with explicit boundary instructions to the AI synthesizer.

### 4. API Abuse Prevention & Regeneration Throttling
- Limits customer review regenerations to **3 per session** (`MAX_REGENERATIONS_PER_SESSION = 3`).
- Prevents malicious automated token draining while providing customers plenty of flexibility to tweak tone or length.

### 5. UUID Schema Integrity & PostgreSQL Type Safety
- Generates RFC 4122 v4 UUIDs via `generateSecureUuid()` and validates them using `isValidUuid()`.
- Resolves human-readable QR campaign codes (e.g. `TABLE-ALL`, `counter`) to valid UUID foreign keys before database upserts, preventing PostgreSQL syntax cast exceptions.

### 6. Production Configuration Fail-Safe
- In production (`import.meta.env.PROD`), missing Supabase configuration renders a clear [`ConfigurationErrorScreen.tsx`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/src/components/ConfigurationErrorScreen.tsx).
- Prevents the application from silently failing or exposing fallback mock data in public production environments.

---

## ⚖️ Ethical Review Guarantee & Regulatory Compliance

ReviewFlow AI is built in strict adherence to **Google Business Profile Policies**, **FTC 16 CFR Part 255 Guidelines**, and international consumer protection standards:

| Principle | Ethical Guarantee | Technical Implementation |
| :--- | :--- | :--- |
| **No Auto-Posting / Bot Reviews** | Reviews are NEVER posted automatically to Google. | The human customer must explicitly click "Copy Review" and manually paste into the official Google dialog. |
| **Zero Hallucinations** | Reviews only contain facts verified by the customer. | Gemini instructions strictly forbid inventing dishes, employee names, or experiences not explicitly selected by the customer. |
| **No Review Gating / Filtering** | Negative feedback is NEVER blocked or redirected. | All customers reach the Google Review destination regardless of whether their feedback is positive, neutral, or critical. |
| **Preservation of Critical Feedback** | Honest critiques are preserved accurately. | If a customer notes that food was cold or service took long, the AI draft preserves the critique honestly. |
| **Customer Control** | The customer is the sole author of record. | The review draft is fully editable inside an interactive textarea before copying. |
| **Zero Customer PII** | No customer tracking or surveillance. | Customers are never asked for email, phone number, name, or login credentials to submit a review. |

---

## 🏛️ System Architecture & Data Flow

### Customer Review Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer Smartphone
    participant Web as ReviewFlow Web App
    participant Edge as Supabase Edge Function
    participant Gemini as Google Gemini 2.5 Flash
    participant DB as Supabase PostgreSQL
    actor Google as Official Google Maps

    Customer->>Web: Scan physical QR code (/r/my-cafe/table-1)
    Web->>DB: Query active business profile & questions by slug
    Web->>DB: Resolve campaign UUID & record scan event (qr_scans table, deduplicated)
    Web-->>Customer: Render branded questions & chip choices
    Customer->>Web: Select chips & enter answers
    Customer->>Web: Tap "Generate Review"
    Web->>Web: Sanitize inputs & redact prompt injections
    Web->>Edge: POST /functions/v1/generate-review (answers, tone, lang)
    Edge->>Gemini: Synthesize first-person draft within <customer_facts>
    Gemini-->>Edge: Return structured JSON (reviewText, sentiment, confidence)
    Edge-->>Web: Return verified review draft
    Web->>DB: Upsert review_session record (UUID, status: 'GENERATED')
    Web-->>Customer: Display editable draft & tone tweaks
    Customer->>Web: Tap "Copy & Open Google Reviews"
    Web->>Customer: Copy review text to clipboard
    Web->>DB: Update review_session (status: 'COPIED')
    Web->>Google: Open verified Google Review URL (target="_blank", rel="noopener,noreferrer")
    Customer->>Google: Paste clipboard & publish review
```

---

## 🗄️ Database Schema & Row-Level Security (RLS)

### Entity Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--o{ BUSINESSES : "owns"
    BUSINESSES ||--|| BUSINESS_SETTINGS : "configures"
    BUSINESSES ||--o{ REVIEW_QUESTIONS : "has"
    BUSINESSES ||--o{ QR_CAMPAIGNS : "deploys"
    BUSINESSES ||--o{ REVIEW_SESSIONS : "receives"
    QR_CAMPAIGNS ||--o{ REVIEW_SESSIONS : "originates"
    REVIEW_SESSIONS ||--o{ REVIEW_RESPONSES : "contains"
    BUSINESSES ||--o{ QR_SCANS : "logs"
    BUSINESSES ||--o{ AUDIT_LOGS : "records"
    BUSINESSES ||--o{ ANALYTICS_EVENTS : "tracks"
```

### Database Tables & Security Policies

| Table Name | Description | RLS Policy Details |
| :--- | :--- | :--- |
| `businesses` | Tenant profile: name, category, slug, Google Review URL | `SELECT`: Public for active businesses; Owner manages own records via `auth.uid() = owner_id`. `DELETE CASCADE` on auth user removal. |
| `business_settings` | Tenant preferences: default tone, language, review length | `SELECT`: Public for active businesses; `UPDATE`: Restricted to authenticated business owner. |
| `review_questions` | Dynamic questionnaires: question text, type, options JSON | `SELECT`: Public for active questions; `ALL`: Restricted to business owner. |
| `qr_campaigns` | Physical QR placements (`table-1`, `counter`, `bill`) | `SELECT`: Public for active campaigns (`is_active = TRUE`); Owner has full management access. |
| `review_sessions` | Anonymous customer interaction records | `INSERT`: Public with valid `business_id`; `UPDATE`: Restricted to active status (`STARTED`, `GENERATED`, `COPIED`); `SELECT`: Owner only. |
| `review_responses` | Answers to individual questions for compliance verification | `INSERT`: Public with valid `session_id`; `SELECT`: Owner only. |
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
├── tailwind.config.js                   # Tailwind theme, typography & responsive breakpoints
├── tsconfig.json                        # TypeScript strict compiler options
├── tsconfig.app.json                    # Application TypeScript config
├── tsconfig.node.json                   # Node tools TypeScript config
├── postcss.config.js                    # PostCSS plugins (Autoprefixer, Tailwind)
├── index.html                           # Single-page application entry HTML
├── .env.example                         # Environment variables template
├── metadata.json                        # App manifest & capabilities
│
├── src/                                 # Web SaaS Frontend Codebase
│   ├── main.tsx                         # React 19 root mounting
│   ├── App.tsx                          # App routing, responsive layout & fail-safe guard
│   ├── index.css                        # Tailwind directives & custom utilities (.no-scrollbar)
│   ├── types/
│   │   └── index.ts                     # Domain TypeScript interfaces & type definitions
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
│       ├── QuestionBuilderPage.tsx      # Questionnaire editor with 10+ industry presets
│       ├── ReviewsPage.tsx              # Review session history & keyword search
│       ├── AnalyticsPage.tsx            # True funnel metrics & placement comparison table
│       ├── SettingsPage.tsx             # Brand settings & Google URL configuration
│       ├── AuthPage.tsx                 # Owner login, registration & password reset
│       └── CustomerReviewPage.tsx       # Mobile-first customer review assistant (/r/:slug)
│
├── tests/                               # Automated Test Suites
│   └── validation.test.ts               # Unit tests (URL security, sanitization, limits, UUIDs)
│
├── supabase/                            # Supabase Backend Infrastructure
│   ├── migrations/
│   │   └── 20260928000001_init.sql      # Schema, cascading FKs, composite indexes & RLS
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
        ├── build.gradle.kts
        ├── src/main/AndroidManifest.xml
        └── src/main/java/com/example/   # Kotlin MVVM, Room DB, Material 3 & Kiosk mode
```

---

## 🚀 Step-by-Step Installation & Setup

### Prerequisites
* **Node.js**: `v18.x`, `v20.x`, or `v22+` (Node 22+ recommended for native `--test`)
* **npm**: `v9.x` or `v10+`
* **Git** installed on your workstation

---

### 1. Clone the Repository & Install Dependencies
```bash
git clone https://github.com/your-username/review-assistant.git
cd review-assistant
npm install
```

---

### 2. Configure Environment Variables
Copy the `.env.example` file to create your local `.env`:
```bash
cp .env.example .env
```

Open `.env` in your code editor and populate your settings:

```env
# -----------------------------------------------------------------------------
# Supabase Configuration (Required for Production)
# -----------------------------------------------------------------------------
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key

# -----------------------------------------------------------------------------
# Development Options
# Set to 'true' to allow local mock storage when running offline in dev mode.
# In production builds (npm run build / production hosting), local fallback is NEVER permitted.
# -----------------------------------------------------------------------------
VITE_ENABLE_LOCAL_DEV_FALLBACK=true
```

> [!IMPORTANT]
> **Zero Client Secrets**: Do **not** place `GEMINI_API_KEY` in this file. The Gemini API key belongs strictly inside Supabase Edge Function secrets to prevent browser leakage.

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

### 4. Run Automated Security & Validation Tests
Run the built-in Node test suite:
```bash
npm test
```
All 10 security tests verify:
* Google Review URL HTTPS and domain whitelist enforcement
* Blocking of `javascript:`, `data:`, and spoofed phishing domains
* HTML tag stripping and prompt-injection phrase redaction
* Enforced 500-character input caps
* Enforced 3-regeneration session limits
* RFC 4122 UUID validation and secure generation

---

### 5. Build for Production
To test TypeScript compilation and generate the production bundle:
```bash
npm run build
```
Optimized assets are written to the `dist/` folder with vendor chunk splitting.

---

## 📦 Supabase Cloud Deployment & Edge Functions

Follow these steps to deploy the production backend:

### Step 1: Create a Supabase Project
1. Log in to [Supabase](https://supabase.com/).
2. Click **New Project**, choose your organization, and select your preferred region.

### Step 2: Run the Database Migrations
1. Open the **SQL Editor** in your Supabase dashboard.
2. Open [`supabase/migrations/20260928000001_init.sql`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/supabase/migrations/20260928000001_init.sql).
3. Copy and paste the entire script into the SQL Editor and click **Run**.
4. This creates all tables, indexes, foreign key cascades, and Row-Level Security policies.

### Step 3: Deploy Edge Functions
Install the Supabase CLI if you haven't already:
```bash
npm install -g supabase
```

Log in and link your project:
```bash
supabase login
supabase link --project-ref your-project-id
```

Deploy the two edge functions:
```bash
supabase functions deploy generate-review
supabase functions deploy track-analytics
```

### Step 4: Set the Gemini Secret
Set your Google Gemini API key as a secure server secret in Supabase:
```bash
supabase secrets set GEMINI_API_KEY=AIzaSyYourActualGeminiKeyHere
```

---

## 🤖 Companion Android App (`android-legacy/`)

The repository includes a complete companion Android application located in [`android-legacy/`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/android-legacy/). It serves as an in-store tablet kiosk prototype.

### Key Capabilities:
* **Tablet Kiosk Mode**: Place an Android tablet at checkout for customers who prefer to review on a dedicated store screen.
* **Room Database**: Offline local storage with SQLite entities mirroring the Supabase schema.
* **Direct Intent Launch**: Uses native Android intents to open the official Google Maps app review dialog directly.

### Building the Android App:
1. Open Android Studio.
2. Select **Open Project** and navigate to `review-assistant/android-legacy`.
3. Allow Gradle to sync.
4. Build the debug APK:
   ```bash
   cd android-legacy
   ./gradlew :app:assembleDebug
   ```

---

## 🧪 Verification, Typechecking & Testing

Use the following commands to verify code quality and build integrity:

```bash
# 1. Run automated security & validation test suite
npm test

# 2. Run strict TypeScript compiler verification without emitting files
npx tsc --noEmit

# 3. Compile and bundle for production
npm run build

# 4. Preview the production build locally
npm run preview
```

### Verified Test Output:
```text
▶ Security & Validation Test Suite
  ▶ validateGoogleReviewUrl
    ✔ should approve valid Google Review URLs (0.92ms)
    ✔ should reject non-HTTPS URLs (0.27ms)
    ✔ should reject phishing domains and subdomain spoofing (0.48ms)
    ✔ should reject javascript:, data:, and empty strings (0.29ms)
  ✔ validateGoogleReviewUrl (2.90ms)
  ▶ sanitizeCustomerInput
    ✔ should strip HTML tags (0.44ms)
    ✔ should redact prompt injection attempts (0.30ms)
    ✔ should enforce 500 max characters limit (0.13ms)
  ✔ sanitizeCustomerInput (2.03ms)
  ▶ Session Constraints
    ✔ should strictly limit regenerations to 3 per session (0.15ms)
  ✔ Session Constraints (0.26ms)
  ▶ UUID Integrity
    ✔ should validate RFC 4122 UUID strings accurately (0.30ms)
    ✔ should generate valid RFC-compliant UUIDs (2.33ms)
  ✔ UUID Integrity (2.77ms)
✔ Security & Validation Test Suite (8.55ms)
ℹ tests 10, suites 5, pass 10, fail 0
```

---

## ❓ Troubleshooting & FAQ

#### Q: How do I find my Google Review URL?
1. Open Google Search and search for your business name.
2. Under your Business Profile manager, click **Ask for reviews**.
3. Copy the short link provided (e.g. `https://g.page/r/.../review` or `https://search.google.com/local/writereview?placeid=...`).
4. Paste it into **Settings** in ReviewFlow AI. The system will automatically validate the link.

#### Q: Why do I see the "Configuration Required" screen in production?
In production mode, ReviewFlow AI prevents silent data loss or mock data exposure by requiring valid Supabase credentials. Make sure you have set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's environment variables (e.g. Vercel, Netlify).

#### Q: Can I run the app locally without a Supabase project?
Yes! In local development (`npm run dev`), the app includes a complete offline simulator (`localStore`) with pre-seeded demo businesses. Ensure `VITE_ENABLE_LOCAL_DEV_FALLBACK=true` in your `.env`.

#### Q: How does ReviewFlow AI avoid violating Google's review policies?
ReviewFlow AI adheres strictly to Google's anti-incentivization and review-gating rules:
1. No compensation or gifts are offered for reviews.
2. All feedback (positive or critical) is routed directly to Google.
3. The customer reviews, edits, and submits the review themselves.

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
