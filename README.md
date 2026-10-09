# ReviewFlow 🌟 — Enterprise AI Review Assistant & Omnichannel SaaS Platform

> **“Turn real experiences into genuine reviews while protecting your reputation.”**
>
> ReviewFlow is an all-in-one, multi-location AI review generation, private negative feedback deflection shield, printable standee design studio, omnichannel customer outreach, and native Android mobile operations SaaS platform.

[![React](https://img.shields.io/badge/React-19.0-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Android](https://img.shields.io/badge/Android-SDK%2034-3DDC84?logo=android&logoColor=white)](https://developer.android.com/)
[![Kotlin](https://img.shields.io/badge/Kotlin-1.9.24-7F52FF?logo=kotlin&logoColor=white)](https://kotlinlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%26%20RLS-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Business Profile](https://img.shields.io/badge/Google%20Business%20Profile-API%20v1-4285F4?logo=google&logoColor=white)](https://developers.google.com/my-business)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-Edge%20Functions-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Security](https://img.shields.io/badge/Security-Zero%20Client%20Tokens-brightgreen)](https://supabase.com/docs/guides/functions)
[![Tests](https://img.shields.io/badge/Tests-50%2F50%20Passing-success)](tests/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📑 Table of Contents

1. [📖 Product Vision & SaaS Architecture](#-product-vision--saas-architecture)
2. [🔗 Web (`web/`) & Mobile App (`app/`) Dual-Platform Relationship & Connection Logic](#-web-web-mobile-app-app-dual-platform-relationship--connection-logic)
   - [Architectural Separation & Purpose](#architectural-separation--purpose)
   - [End-to-End Feedback & Resolution Data Flow](#end-to-end-feedback--resolution-data-flow)
   - [Unified Shared Data Layer](#unified-shared-data-layer)
   - [Native Hardware & AndroidBridge Integration](#native-hardware--androidbridge-integration)
3. [🏛️ The 9 Core Enterprise Pillars](#️-the-9-core-enterprise-pillars)
4. [🔄 The Frictionless Customer Review Journey & Instant Auto-Reply](#-the-frictionless-customer-review-journey--instant-auto-reply)
5. [📈 Google Search Keywords & Local SEO Ranking Booster](#-google-search-keywords--local-seo-ranking-booster)
6. [🤖 Live Reviews Sync & AI Auto-Pilot Mode](#-live-reviews-sync--ai-auto-pilot-mode)
7. [🛡️ Negative Feedback Deflection Shield & Private Inbox](#️-negative-feedback-deflection-shield--private-inbox)
8. [🌐 Multi-Platform Review Destinations Hub](#-multi-platform-review-destinations-hub)
9. [🖨️ Printable Standee Studio & PDF Engine](#️-printable-standee-studio--pdf-engine)
10. [💳 SaaS Monetization, Tiers & Quota Engine](#-saas-monetization-tiers--quota-engine)
11. [📲 Omnichannel Outreach (WhatsApp, SMS, Email, CSV)](#-omnichannel-outreach-whatsapp-sms-email-csv)
12. [👥 Staff Attribution & Gamification Leaderboard](#-staff-attribution--gamification-leaderboard)
13. [🧩 Embeddable Social Proof Widgets](#-embeddable-social-proof-widgets)
14. [🏢 Google Business Profile OAuth & Owner Onboarding](#-google-business-profile-oauth--owner-onboarding)
15. [🛡️ Security Hardening & Zero-Leakage Architecture](#️-security-hardening--zero-leakage-architecture)
16. [🗄️ Database Schema, Migrations & RLS Policies](#️-database-schema-migrations--rls-policies)
17. [🗂️ Detailed Project Directory Structure](#️-detailed-project-directory-structure)
18. [🚀 Quickstart & Development Server](#-quickstart--development-server)
19. [🧪 Automated Test Suite & Production Build](#-automated-test-suite--production-build)
20. [❓ Frequently Asked Questions (FAQ)](#-frequently-asked-questions-faq)
21. [📄 License](#-license)

---

## 📖 Product Vision & SaaS Architecture

### Why ReviewFlow?
Every physical and online business faces two fundamental challenges:
1. **The Positive Review Desert**: Over 90% of delighted customers walk out without writing a review due to *blank-screen paralysis* and keyboard fatigue.
2. **The 1-Star Blindside**: Frustrated customers who encountered minor service mishaps immediately post a permanent 1-star public Google review because there was no instant, private channel to reach the management.

### The ReviewFlow Solution
ReviewFlow solves both problems simultaneously through a synchronized **Web + Mobile App Ecosystem**:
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
   WhatsApp 1-Click Link,   Waiters & Team Leader-     Auto-Reply Engine         Floating Badge, Modals,
   SMS, Email & CSV Bulk    board & QR tracking        Always-on auto-pilot      Copyable embed HTML/JS
         │
         └───────────────────────────────────┐
                                             ▼
                                  9. SEARCH KEYWORDS & SEO
                                    Local Pack ranking booster,
                                    dish/service auto-extraction,
                                    SERP simulator & auto-replies
```

---

## 🔗 Web (`web/`) & Mobile App (`app/`) Dual-Platform Relationship & Connection Logic

ReviewFlow is architected as a **cohesive two-tier ecosystem**: the **Web Platform (`web/`)** acts as the business's centralized Administrative & Marketing Headquarters, while the **Mobile Android App (`app/`)** serves as the on-ground Storefront & POS Operations Companion.

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                REVIEWFLOW UNIFIED ECOSYSTEM                                    │
└────────────────────────────────────────────────┬────────────────────────────────────────────────┘
                                                 │
                  ┌──────────────────────────────┴──────────────────────────────┐
                  ▼                                                             ▼
   ┌───────────────────────────────┐                             ┌───────────────────────────────┐
   │        WEB APPLICATION        │                             │      ANDROID MOBILE APP       │
   │           (`web/`)            │                             │           (`app/`)            │
   │  Administrative & Public Hub  │                             │   On-Ground Store Operations  │
   ├───────────────────────────────┤                             ├───────────────────────────────┤
   │ • Owner Onboarding & OAuth    │                             │ • Live Standee / Counter Mode │
   │ • Full Multi-Location Suite   │                             │ • Floor Staff Shift Switcher  │
   │ • Standee Studio & PDF Print  │                             │ • Instant Shield Alert Inbox  │
   │ • SEO Keyword Harvester & SERP│                             │ • 1-Tap Native WhatsApp/Dial  │
   │ • SaaS Billing & Quota Engine │                             │ • Live Reviews Monitoring     │
   │ • Staff Leaderboard Directory │                             │ • Gemini AI Auto-Pilot Review │
   │ • 4-Step Customer Review Flow │                             │ • Native AndroidBridge Bridge │
   └──────────────┬────────────────┘                             └──────────────┬────────────────┘
                  │                                                             │
                  │                      ┌────────────────┐                     │
                  └─────────────────────>│ SHARED STORAGE │<────────────────────┘
                                         │ & BACKEND SYNC │
                                         │ (Supabase SQL  │
                                         │ + Local State) │
                                         └───────┬────────┘
                                                 │
                                                 ▼
                                     ┌───────────────────────┐
                                     │  PHYSICAL CUSTOMER    │
                                     │   (Table QR / NFC)    │
                                     └───────────────────────┘
```

### Architectural Separation & Purpose

| Dimension | Web Application (`web/`) | Android Mobile Application (`app/`) |
|:---|:---|:---|
| **Primary Audience** | Business Owners, CMOs, General Managers, Marketing Agencies | Store Managers, Front-Desk Hosts, Floor Supervisors, Waitstaff |
| **Primary Context** | Office desktop, laptop, tablet, or web browser | Cashier counter tablet, manager's smartphone, digital table standee |
| **Key Responsibilities**| • Complete SaaS onboarding & Google Business Profile linking<br>• Subscription tier management (Stripe)<br>• Standee design studio & high-res vector PDF generation<br>• Question builder & experience chips customization<br>• Multi-platform review destination configurations<br>• Search keyword bank management & SERP simulation<br>• **Hosts the public customer review funnel (`/r/:slug`)** | • Operates as a dynamic, interactive counter standee<br>• Staff assignment on the fly (e.g., Table 4 assigned to Marco)<br>• Instant triage for intercepted 1★–3★ customer grievances<br>• Direct hardware dialing and WhatsApp customer launch<br>• Real-time review feed monitoring with 1-tap AI reply approvals<br>• Multi-location branch switching on the floor |
| **Tech Stack** | React 19, TypeScript 5.7, Vite 6.4, Tailwind CSS 3.4 | Android SDK 34, Kotlin 1.9, Hardware AndroidBridge, Hardware Intents |

---

### End-to-End Feedback & Resolution Data Flow

The following sequence details how the Web and Mobile applications interact dynamically during daily operations:

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Floor Staff / Host
    participant App as Android Mobile App (app/)
    actor Cust as Customer
    participant Web as Web Review Flow (web/)
    participant DB as Supabase / Storage
    participant Mgr as Store Manager (Mobile)

    Staff->>App: Selects active shift & attributed staff (e.g., Marco)
    App->>App: Updates live Standee QR (reviewflow.me/slug?staff=marco)
    Cust->>App: Scans QR code or taps phone on NFC standee
    Cust->>Web: Opens Customer Review Funnel on customer's phone
    
    alt Positive Experience (4★ or 5★)
        Cust->>Web: Answers 3-4 food & service chips
        Web->>Web: Gemini synthesizes authentic review draft
        Cust->>Web: Copies text & sees Instant Auto-Reply thank-you card
        Cust->>Web: Clicks "Open Google" to paste & post publicly
        Web->>DB: Records review conversion + attributes points to Marco
        DB->>App: Live Reviews tab updates with review + AI reply draft
        Mgr->>App: Taps "Approve & Post" to publish reply to Google
    else Critical Experience (1★ to 3★)
        Cust->>Web: Rates 1-2★ or flags service complaint
        Web->>Web: Reputation Shield intercepts grievance privately
        Cust->>Web: Submits details (Name, Phone, Grievance details)
        Web->>DB: Saves to private_feedbacks (status: UNRESOLVED)
        DB->>App: Urgent alert appears on Mobile App Reputation Shield
        Mgr->>App: Taps "1-Tap WhatsApp Action" or Phone icon
        App->>App: AndroidBridge triggers native WhatsApp/Phone dialer
        Mgr->>Cust: Resolves issue privately with apology & perk
        Mgr->>App: Updates grievance status to RESOLVED
        App->>DB: Syncs RESOLVED status back to central database
    end
```

---

### Unified Shared Data Layer

Both the Web Application and the Android Mobile Application are powered by identical domain entities and maintain 100% interoperability:

1. **`businesses` & `business_settings`**:
   - Master profiles, brand colors, Google Place IDs, and default rating thresholds (e.g., minimum 4★ for public redirection).
2. **`business_staff`**:
   - Staff directory created and managed on the Web platform, selectable on the Mobile App standee screen to attribute reviews to servers.
3. **`private_feedbacks`**:
   - Intercepted critical customer complaints. Filed through the Web customer review funnel (`CustomerReviewPage.tsx`), immediately surfaced on both the Web Private Inbox (`/inbox`) and the Mobile Android Shield screen (`Inbox` tab).
4. **`synced_reviews`**:
   - Central review repository from Google, Yelp, and TripAdvisor. AI auto-pilot drafts are generated and can be approved from either platform.
5. **`reviewflow_storage_v1` Protocol**:
   - Offline-first fallback schema ensuring seamless state synchronization even when developing locally without active cloud connections.

---

### Native Hardware & AndroidBridge Integration

The Android mobile application utilizes a specialized native bridge ([`MainActivity.kt`](file:///c:/MY_ALL_ITEM/my%20all%20app/review-assistant/app/app/src/main/java/com/reviewflow/app/MainActivity.kt)) that extends web technology with native Android OS capabilities:

- 🟢 **Native WhatsApp Intent Routing**:
  ```kotlin
  @JavascriptInterface
  fun openWhatsAppWithPhone(phone: String, message: String) {
      val cleanPhone = phone.replace("+", "").replace(" ", "").replace("-", "")
      val uri = Uri.parse("https://api.whatsapp.com/send?phone=$cleanPhone&text=${Uri.encode(message)}")
      context.startActivity(Intent(Intent.ACTION_VIEW, uri))
  }
  ```
  Allows the manager to contact an aggrieved customer with a single tap directly into WhatsApp, bypassing copy-pasting numbers.
- 📞 **Native Phone Dialer Integration**:
  ```kotlin
  @JavascriptInterface
  fun dialPhone(phone: String) {
      val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:${Uri.encode(phone)}"))
      context.startActivity(intent)
  }
  ```
- 📤 **System Share Sheet**:
  Native Android `ACTION_SEND` intent enables one-tap dispatch of review invite links to WhatsApp, Telegram, SMS, or Slack.
- 🌐 **Deep Link & URL Interception**:
  The `WebViewClient` intercepts `tel:`, `mailto:`, and `whatsapp:` links, safely handing them to the Android OS package manager with zero webview crashes.

---

## 🏛️ The 9 Core Enterprise Pillars

| Pillar | Route | Description | Key Capabilities |
|:---|:---|:---|:---|
| **1. Reputation Shield** | `/inbox` | Negative feedback deflection & private resolution | Catches 1-3★ sentiment, manager inbox, status tracking (`UNRESOLVED` ➔ `CONTACTED` ➔ `RESOLVED`), 1-tap WhatsApp outreach. |
| **2. Multi-Platform Hub** | `/destinations` | Cross-platform review distribution | Connects Google, TripAdvisor, Yelp, Facebook, Trustpilot, Zomato; allows customers to choose their preferred platform. |
| **3. Standee Studio** | `/qr-studio` | Visual print designer & instant PDF generator | A5 Table Tents, Acrylic Counter Stands, Window Stickers, and Bill Slips with live preview and browser print engine. |
| **4. SaaS Monetization** | `/billing` | Stripe-ready 4-tier subscription billing | Free, Starter, Pro, Enterprise tiers with dynamic review quotas, standee limits, and real-time monthly usage progress bars. |
| **5. Omnichannel Outreach** | `/invites` | Direct review request delivery | 1-click WhatsApp message triggers, mobile SMS, email mailto generator, and CSV bulk campaign guidelines. |
| **6. Staff Leaderboard** | `/staff` | Waiter and team review attribution | Attributed QR codes (`?staff=ID`), team leaderboards, star ratings average, and Gold/Silver/Bronze podium rankings. |
| **7. Live Reviews & AI Replies**| `/live-reviews`| Real-time reputation management & auto-pilot | Centralized review feed across platforms, Always-On AI Auto-Pilot, pending review batch runner, and keyword-injected responses. |
| **8. Social Proof Widgets** | `/widgets` | Website embeddable proof widgets | Floating review badges, review funnel popups, and footer CTA banners with copyable `<script>` integration. |
| **9. Search Keywords & Local SEO**| `/seo-keywords`| Google Search & Maps Local Pack booster | Auto-extracts dish/service keywords from reviews, manages target keyword bank, weaves keywords into replies, and live SERP simulator. |

---

## 🔄 The Frictionless Customer Review Journey & Instant Auto-Reply

The customer review flow (`/review/:slug` or `/r/:slug`) is **100% login-free** and completes in under **45 seconds**:

```
┌───────────┐      ┌────────────┐      ┌─────────────┐      ┌───────────┐      ┌──────────┐      ┌──────────┐      ┌───────────────┐
│ 1. SCAN   │ ───> │ 2. ANSWER  │ ───> │ 3. CONFIRM  │ ───> │ 4. WRITE  │ ───> │ 5. EDIT  │ ───> │ 6. COPY  │ ───> │ 7. AUTO-REPLY │
│ Table QR  │      │ Quick-Tap  │      │ Experience  │      │ AI Draft  │      │ Personal │      │ Text to  │      │ + GOOGLE POST │
│ or Stand  │      │ Chips      │      │ Bullet List │      │ Synthesis │      │ Rewrites │      │ Clipbrd  │      │ Direct Launch │
└───────────┘      └────────────┘      └─────────────┘      └───────────┘      └──────────┘      └──────────┘      └───────────────┘
```

1. **Step 1 — Share (`QUESTIONS`)**: Customer taps 3–5 experience chips (food ordered, service quality, ambiance, highlights).
2. **Step 2 — Confirm (`CONFIRM_FACTS`)**: Fact-extraction screen validates exact points shared with zero AI hallucination.
3. **Step 3 — Draft & Edit (`DRAFT_EDIT`)**: Editable first-person draft generated with 5 plain-language rewrite pills:
   - *"Make it shorter"*
   - *"Make it more natural"*
   - *"Make it friendlier"*
   - *"Make it more detailed"*
   - *"Try another version"*
4. **Step 4 — Copy, Instant Auto-Reply & Direct (`COPIED_SUCCESS`)**:
   - **1-Click Clipboard Copy**: Formatted review text copied instantly.
   - **Instant Restaurant Auto-Reply Card**: The customer immediately sees a personalized thank-you card from the restaurant management directly on their screen, acknowledging the exact dishes they enjoyed and expressing genuine appreciation in real time.
   - **Zero-Friction Redirect**: Direct button opens Google Reviews (or alternative selected platform) with a toast instructing *"Paste & hit Submit on Google"*.

---

## 📈 Google Search Keywords & Local SEO Ranking Booster

Physical businesses thrive on **Google Local Pack** and **Google Maps #1 ranking**. When nearby customers search for high-intent queries like:
- *"best butter chicken near me"*
- *"crispy thin-crust pizza in town"*
- *"cozy cafe with fast wifi for work"*

Google's ranking algorithm directly evaluates **customer review text** and **business owner review responses** to match keywords and determine local relevance. ReviewFlow turns every customer interaction into an organic SEO asset (`/seo-keywords`).

```
┌────────────────────────────────────────────────────────────────────────┐
│               ReviewFlow Dual-Engine SEO Architecture                  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
          ┌─────────────────────────┴─────────────────────────┐
          ▼                                                   ▼
 1. AUTO KEYWORD HARVESTER                           2. TARGET KEYWORD BANK
    Extracts dishes, food items, &                      Owner defines target search
    experience words from customer                      phrases to dominate local
    answers & submitted reviews                         Google Search & Maps results
          │                                                   │
          └─────────────────────────┬─────────────────────────┘
                                    │
                                    ▼
                     3. CONTEXTUAL AI WEAVING ENGINE
                        Weaves target ranking keywords
                        naturally into:
                        • Customer Review Drafts
                        • Instant Customer Auto-Replies
                        • Google Live Review Responses
                                    │
                                    ▼
                4. GOOGLE MAPS #1 LOCAL PACK RANKING
                   Higher prominence in local search,
                   increased foot traffic & organic diners
```

### Key Capabilities of the SEO Hub:
- 🍽️ **Automatic Dish & Service Extraction**: Parses survey answers and review content with intelligent stop-word cleaning (`cleanKeyword()`) to identify what real customers love most.
- 🎯 **Target Keyword Management**: Business owners can add target ranking keywords (e.g., *"tandoori chai"*, *"handcrafted sourdough"*, *"romantic dinner"*), view search hit frequencies, and toggle **Target for SEO**.
- 🔍 **Live Google Search & Maps Local Pack Simulator**: Real-time visual simulation of Google SERP showing the restaurant's #1 organic rank and 3-Pack listing preview for active target keywords.
- ⚡ **Auto-Pilot Integration**: Every automatic reply crafts authentic sentences incorporating the business's active target keywords, elevating Google's contextual indexation score.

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
- **Manager Inbox (`/inbox` on Web, `Inbox` tab on Mobile)**:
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

## 🤖 Live Reviews Sync & AI Auto-Pilot Mode

Manage incoming public reviews and automate owner responses in a centralized hub (`/live-reviews` on Web, `Reviews` tab on Mobile):

- **Unified Multi-Platform Feed**: Displays customer reviews synchronized across Google, TripAdvisor, Yelp, Facebook, Trustpilot, and Zomato with platform badges, star ratings, and verified timestamps.
- **Always-On AI Auto-Pilot Switch**:
  - When enabled in `/settings` or `/live-reviews`, every new incoming review automatically triggers an intelligent, personalized reply draft.
  - Crafts warm, appreciative thank-yous for 4–5★ reviews, weaving in the customer's highlighted dishes and target SEO keywords.
  - Crafts compassionate, solution-oriented recovery replies for 1–3★ critical reviews, inviting private resolution without escalating publicly.
- **⚡ Batch Auto-Pilot Runner**: One-click *"Auto-Reply to Pending ({count})"* button instantly drafts replies for all unprocessed reviews in the backlog.
- **SEO Keyword Tagging**: Displays dynamic badges indicating which target ranking keywords (e.g., `#butter chicken`, `#cozy ambiance`) were successfully weaved into each auto-reply.
- **Owner Control & Manual Overrides**: Review drafts can be edited, re-synthesized, or published with a single click.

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
├── web/                                       # SaaS Web Application (React 19 + TypeScript + Vite + Tailwind)
│   ├── index.html                             # Root HTML with Google Fonts Plus Jakarta Sans
│   ├── package.json                           # Dependencies & scripts
│   ├── vite.config.ts                         # Vite build configuration with manual chunk splitting
│   ├── tsconfig.json                          # Strict TypeScript configuration
│   ├── tailwind.config.js                     # Tailwind theme & design tokens
│   ├── src/
│   │   ├── main.tsx                           # React DOM root entry point
│   │   ├── App.tsx                            # Central routing, layout wrapper & toast provider
│   │   ├── index.css                          # Plus Jakarta Sans typography & global CSS rules
│   │   ├── types/
│   │   │   └── index.ts                       # Comprehensive TypeScript domain models & types
│   │   ├── context/
│   │   │   ├── AuthContext.tsx                # Supabase Auth & Google OAuth provider
│   │   │   ├── BusinessContext.tsx            # Master multi-location business & SaaS state
│   │   │   └── NotificationContext.tsx        # Global toast notification system
│   │   ├── lib/
│   │   │   ├── googleBusiness.ts              # Google OAuth state CSRF, API adapters & categories
│   │   │   ├── supabase.ts                    # Supabase client & local mock storage fallback
│   │   │   ├── gemini.ts                      # AI review synthesis edge client
│   │   │   ├── seoKeywords.ts                 # Search keyword extraction, normalization & auto-reply synthesizer
│   │   │   └── validation.ts                  # URL validator, input sanitizer & UUID helpers
│   │   ├── data/
│   │   │   └── questionPresets.ts             # 8 neutral industry question presets
│   │   ├── components/
│   │   │   ├── Navbar.tsx                     # Header with location switcher, badges & dropdowns
│   │   │   ├── Footer.tsx                     # Semantic accessible footer
│   │   │   ├── ProtectedRoute.tsx             # Route guard for owner dashboard pages
│   │   │   ├── ErrorBoundary.tsx              # React error boundary
│   │   │   ├── QrCodeCard.tsx                 # Standee card with SVG download & print
│   │   │   └── ConfigurationErrorScreen.tsx   # Production missing-config guidance
│   │   ├── features/
│   │   │   ├── private-feedback/
│   │   │   │   └── PrivateFeedbackInbox.tsx   # Negative feedback interception & WhatsApp resolver
│   │   │   ├── destinations/
│   │   │   │   └── DestinationsPage.tsx       # Multi-platform review destinations manager
│   │   │   ├── billing/
│   │   │   │   └── BillingPage.tsx            # 4-tier SaaS pricing cards & quota tracking
│   │   │   ├── omnichannel/
│   │   │   │   └── InvitePage.tsx             # WhatsApp, SMS, Email & CSV review invites
│   │   │   ├── staff/
│   │   │   │   └── StaffPage.tsx              # Staff attribution directory & gamified leaderboard
│   │   │   ├── reviews-manager/
│   │   │   │   └── LiveReviewsPage.tsx        # Live reviews monitoring & Always-On AI Auto-Pilot
│   │   │   ├── seo/
│   │   │   │   └── SeoKeywordsPage.tsx        # Search keyword bank, target toggles & Google SERP simulator
│   │   │   ├── widgets/
│   │   │   │   └── EmbedWidgetPage.tsx        # Social proof embed widgets (badge, modal, banner)
│   │   │   └── qr-studio/
│   │   │       └── StandeeStudioModal.tsx     # Print-ready Standee Studio (Table Tent, Acrylic, etc.)
│   │   └── pages/
│   │       ├── LandingPage.tsx                # Public marketing homepage
│   │       ├── AuthPage.tsx                   # Login & signup
│   │       ├── GoogleOAuthCallbackPage.tsx    # Google OAuth callback & CSRF verification
│   │       ├── OnboardingPage.tsx             # 5-step Google location discovery wizard
│   │       ├── DashboardPage.tsx              # Multi-location owner metrics overview
│   │       ├── QrStudioPage.tsx               # QR Campaign generator & Standee trigger
│   │       ├── QuestionBuilderPage.tsx        # Custom question prompt editor
│   │       ├── ReviewsPage.tsx                # Historical customer review drafts
│   │       ├── AnalyticsPage.tsx              # 7-stage conversion funnel analytics
│   │       ├── SettingsPage.tsx               # Business profile & brand customization
│   │       └── CustomerReviewPage.tsx         # 4-stage mobile customer review flow with instant auto-reply
│   └── tests/
│       ├── google-business.test.ts            # OAuth state, Place ID & category mapper tests
│       ├── validation.test.ts                 # URL security, sanitization & presets tests
│       ├── saas-features.test.ts              # SaaS tiers, deflection shield, staff & print tests
│       └── seo-autoreply.test.ts              # Keyword extraction, normalization, instant replies & auto-pilot tests
├── app/                                       # Native Android Mobile Application
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── java/com/reviewflow/app/
│   │   │   │   └── MainActivity.kt            # AndroidBridge, native intent routing & WebView
│   │   │   └── assets/
│   │   │       └── index.html                 # Complete mobile client app (Shield, AI Auto-Pilot, Standee QR)
│   │   └── build.gradle.kts                   # Gradle app build script (Target & Compile SDK 34)
│   ├── stitch_screens/                        # Stitch design system reference screens & HTML
│   └── build.gradle.kts                       # Root Gradle project build script
├── supabase/
│   ├── migrations/                            # PostgreSQL migrations & RLS policies
│   └── functions/                             # Gemini & Google Business Edge Functions
├── PROJECT_DOCUMENTATION.md                   # Full technical & feature documentation
└── README.md                                  # Complete product & architecture overview
```

---

## 🚀 Quickstart & Development Server

### 1. Web Application (`web/`)
```bash
cd web
npm install
npm run dev
npm test
npm run build
```
Open [http://localhost:3000](http://localhost:3000) (or the port specified in terminal).

### 2. Android Mobile Application (`app/`)
Ensure Android SDK (API 34) and Java 17+ or JBR are configured:
```powershell
cd app
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleDebug
```
The compiled debug APK will be generated at:
`app/app/build/outputs/apk/debug/app-debug.apk`

To install directly to a running Android emulator or physical device via ADB:
```powershell
adb install -r app\app\build\outputs\apk\debug\app-debug.apk
adb shell am start -n com.reviewflow.app.debug/com.reviewflow.app.MainActivity
```

### 3. Environment Setup (Optional for Local Dev)
ReviewFlow includes a **Zero-Crash Local Mock Simulator**. You can run and test every single feature immediately without Supabase cloud credentials.

For production Supabase connectivity, create a `web/.env` file:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_ENABLE_LOCAL_DEV_FALLBACK=true
```

---

## 🧪 Automated Test Suite & Production Build

### Run Web Unit & Integration Tests
ReviewFlow uses Node.js's native test runner for lightning-fast test execution:

```bash
cd web
npm test
```

```
▶ Google Business Profile OAuth & Integration Test Suite (11.3ms)
  ✔ Google OAuth Scope & State Protection
  ✔ generateGoogleReviewUrl
  ✔ mapGoogleCategoryToBusinessCategory
  ✔ Industry Question Presets Availability
  ✔ Zero Client-Side Token Exposure Guarantee

▶ SaaS Features & Business Architecture Test Suite (23.2ms)
  ✔ Subscription Tier Limits & Billing Matrix (Free, Starter, Pro, Enterprise)
  ✔ Multi-Platform Review Destinations (Google, TripAdvisor, Yelp, Facebook, etc.)
  ✔ Reputation Protection: Negative Feedback Shield (UNRESOLVED -> CONTACTED -> RESOLVED)
  ✔ Staff Attribution & Gamification Leaderboard
  ✔ Standee Studio Specifications (Table Tent, Counter Stand, Window, Bill Slip)

▶ SEO Search Keywords & AI Auto-Reply Test Suite (7.4ms)
  ✔ Keyword Cleaning & Normalization (dish names, title casing & stopwords)
  ✔ Keyword Extraction from Customer Answers (multi-answer food extraction)
  ✔ Instant Customer Auto-Reply Generation (English & Hinglish personalized cards)
  ✔ AI Auto-Pilot Review Reply with SEO Keywords (natural injection in replies)
  ✔ LocalStore Search Keywords Bank Lifecycle (add, increment, target toggle, delete)

▶ Security & Validation Test Suite (20.0ms)
  ✔ validateGoogleReviewUrl
  ✔ sanitizeCustomerInput
  ✔ Session Constraints
  ✔ UUID Integrity
  ✔ Industry Question Presets & Neutrality
  ✔ Fact Extraction & Confirmation Integrity

ℹ tests 50 | suites 25 | pass 50 | fail 0 (100% Passing)
```

### Web Type Check & Production Build
```bash
cd web
npx tsc --noEmit
npm run build
```

---

## ❓ Frequently Asked Questions (FAQ)

#### Q: What is the relationship between the Web app (`web/`) and the Android mobile app (`app/`)?
**A:** The **Web app** is the comprehensive management and customer review engine. It runs the owner dashboard, Google OAuth onboarding, SaaS billing, standee PDF generator, SEO keyword engine, and hosts the frictionless web-based customer survey. The **Android mobile app** is designed for the on-ground store floor and cashier counter. It functions as an interactive digital standee with NFC support, lets managers switch active floor staff, provides an instant Reputation Shield alert inbox for intercepted 1-3★ complaints with 1-tap WhatsApp and phone dialing, and lets supervisors approve AI review replies on the go.

#### Q: How does negative feedback reach the mobile app from the website?
**A:** When a customer rates their experience 1★ to 3★ on the web review page, the Reputation Shield deflects them away from public Google reviews and prompts them to file a private complaint. This complaint is immediately written to the shared feedback store (`private_feedbacks`). The mobile app instantly reflects this complaint in its **Inbox** tab under `UNRESOLVED`, enabling the on-duty manager to tap once to open WhatsApp or call the customer before any negative review can hit Google Maps.

#### Q: How does the Search Keywords feature help my restaurant rank higher on Google?
**A:** When hungry consumers search Google for *"best butter chicken"*, *"crispy dosa"*, or *"cozy rooftop cafe"*, Google Maps looks for those exact phrases in your customer reviews and owner responses. ReviewFlow extracts these items from customer feedback, adds them to your SEO Target Bank, and weaves them naturally into generated review drafts and AI auto-replies. As a result, your Google Business Profile gains authority and ranks #1 in the Google Maps 3-Pack for those dish and experience searches.

#### Q: Is the Negative Feedback Shield compliant with Google's policies?
**A:** Yes. Unlike illegal "review gating" systems that forbid customers from accessing Google, ReviewFlow offers a proactive, voluntary option: *"Would you like to resolve this privately with management?"* Customers who still wish to post publicly are never blocked and can proceed to Google with a single tap.

#### Q: Do customers have to install an app or create an account?
**A:** Never. The customer flow is 100% web-based, mobile-optimized, and requires zero logins, passwords, or personal data to generate a review.

#### Q: How does staff attribution work across the mobile app and website?
**A:** Staff profiles and teams are created and managed in the Web dashboard (`/staff`). On the floor, the store manager uses the Mobile App's **Standee** tab to select which staff member is on duty (e.g. Marco). The app generates the attributed QR code (`reviewflow.me/slug?staff=staff_marco`). When guests scan and review, that server's score and star rating automatically update in the team leaderboard.

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

**ReviewFlow** — *Turn Real Experiences into Genuine Reviews.*
