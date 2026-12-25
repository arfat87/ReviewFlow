# 🤝 Contributing to ReviewFlow Growth OS

First off, **thank you for considering contributing to ReviewFlow!** Every bug fix, UI improvement, new integration, test case, or documentation tweak helps local businesses and fellow builders around the world.

Whether you're a senior engineer or opening your very first open-source pull request, you are welcome here.

---

## 🚀 Quick Local Setup (No Paid API Keys Required!)

You can run the entire Customer Web Portal **and** the Company Super-Admin Panel locally in under 60 seconds using the built-in Local Dev Simulator:

```bash
git clone https://github.com/<your-username>/ReviewFlow.git
cd ReviewFlow/web
npm install
VITE_ENABLE_LOCAL_DEV_FALLBACK=true npm run dev
```

In local fallback mode:
- Use the **Dev Role Switcher** to switch between `CUSTOMER`, `SUPPORT_AGENT`, and `SUPER_ADMIN`.
- Test `/dashboard`, `/social-autopost`, `/seo-keywords`, `/live-reviews`, `/inbox`, `/qr-studio`, `/admin`, and `/review/limra-restaurant` immediately.

---

## 💡 Ways You Can Contribute

1. **Fix a Bug** — Browse [open issues](https://github.com/arfat87/ReviewFlow/issues) or report something you spotted while testing locally.
2. **Build a Feature from the Roadmap** — Multi-LLM support, i18n translations, Customer Portal dark mode, Jetpack Compose Android upgrades, WhatsApp Cloud API, Playwright E2E tests, or Docker templates.
3. **Improve UI/UX** — Sharper responsive layouts, accessible components, or printable PDF standee themes.
4. **Strengthen Security & Tests** — Add unit tests in `web/tests/` or harden Supabase RLS policies.
5. **Improve Docs** — Add setup guides, architecture diagrams, or troubleshooting tips.

---

## 🛠️ Pull Request Workflow

1. **Fork** the repository and clone your fork locally.
2. **Create a clean branch** from `main`:
   - Features: `feat/short-description`
   - Bug fixes: `fix/short-description`
   - Docs: `docs/short-description`
   - Tests: `test/short-description`
3. **Keep changes focused** — smaller, well-scoped PRs are much faster to review and merge.
4. **Verify everything passes** before pushing:
   ```bash
   cd web
   npm test            # Must pass all unit & security tests
   npx tsc --noEmit    # Must pass strict TypeScript checks
   npm run build       # Must produce a clean production bundle
   ```
5. **Security Checklist** (Important!):
   - Never expose private API secrets with a `VITE_` prefix.
   - Never bypass PostgreSQL RLS or expose OAuth tokens to `anon` / `authenticated` clients.
   - Keep `VITE_ENABLE_LOCAL_DEV_FALLBACK` strictly disabled in production builds.
6. **Open a Pull Request** against `main` with:
   - A clear title and summary of *what* changed and *why*.
   - Before/After screenshots or GIFs for any UI changes.
   - Reference to the related issue (e.g. `Closes #12`).

---

## 💬 Need Help or Want to Discuss an Idea?

Open a **GitHub Issue** or **Discussion** on [arfat87/ReviewFlow](https://github.com/arfat87/ReviewFlow/issues) describing what you'd like to work on — we're happy to guide you through the codebase and pair on ideas!

Thank you for helping grow **ReviewFlow Growth OS**! 🌟
