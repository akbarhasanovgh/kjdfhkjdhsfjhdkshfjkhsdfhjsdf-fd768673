# EduPath

> AI-powered SAT, IELTS, AP, and DTM preparation platform for Uzbek students.
> Built with Lovable, hosted on Lovable Cloud.

🌐 **Live**: [edupath.uz](https://edupath.uz)
🎨 **Lovable Project**: [lovable.dev](https://lovable.dev)

---

## ✨ What is EduPath?

EduPath helps Uzbek students prepare for international university admissions through:

- 🎯 **SAT / IELTS / AP / DTM mock tests** with authentic College Board questions
- 🤖 **AI Ustoz** — personalized AI tutor for Q&A, essay review, and roadmaps
- 📚 **Vocabulary trainer** with SRS (SM-2 algorithm) and contextual word saving
- 🖼️ **Whiteboard (DOSKA)** — infinite canvas with 22+ educational widgets (Desmos, GeoGebra, PhET, Periodic Table, Wikipedia, PDF viewer, AI tutor, and more)
- 🌍 **Explore Hub** — universities, scholarships, and extracurricular ideas database
- 📊 **Portfolio Builder** with public profile pages
- 🎓 **Course library** for IELTS, SAT, AP, and Math

---

## 🎨 Design Identity

EduPath uses a refined **Apple / OnePrep-inspired** visual language:

- **Surfaces**: Glassmorphic cards (`bg-card/60 backdrop-blur-xl`, `rounded-3xl`)
- **Buttons**: Pill-shaped (`rounded-full`), restrained shadows
- **Typography**: Inter throughout, tight tracking (`-0.04em`) on display sizes
- **Color**: Pure black/white base + coral/orange accent (`hsl(25 95% 53%)`)
- **Gradient text**: `from-primary to-violet-500` for headline emphasis
- **Motion**: Apple ease-out `cubic-bezier(0.22, 1, 0.36, 1)`, soft spring physics
- **Seasonal atmosphere**: Falling petals (spring), leaves (autumn), snow (winter), sunrays (summer) on `/home`
- **Dark mode**: Grok-inspired deep black (`hsl(0 0% 4%)`)

> See `mem://design/style/edupath-identity-v3` for the full design system reference.

---

## 🛠️ Tech Stack

- **Framework**: React 18 + Vite 5 + TypeScript 5
- **Styling**: Tailwind CSS v3, shadcn/ui, Framer Motion
- **Backend**: Lovable Cloud (Supabase under the hood)
  - PostgreSQL with Row-Level Security
  - Edge Functions for AI proxying, College Board integration, IELTS generation
  - Auth (email + Google) with strict allowlist
  - Realtime subscriptions
- **AI**: Lovable AI Gateway
  - Gemini 2.5 Pro → IELTS Reading/Listening, complex reasoning
  - Gemini 2.5 Flash → AI Tutor, Mock Test explanations
  - Gemini 2.5 Flash Lite → simple queries
  - GPT-5 → IELTS Writing evaluation
- **External integrations**: College Board API (SAT questions, cached globally), MyMemory (translations), YouTube IFrame API
- **i18n**: react-i18next, **Uzbek-only** (strict policy — no English fallback)

---

## 🌍 Localization

The platform is **strictly Uzbek**. AI responses, UI strings, and admin-managed content are all in Uzbek. Core pages use hardcoded strings to prevent "flash of English" on load.

> See `mem://product/strict-uzbek-localization`

---

## 💳 Subscription Tiers

| Tier | Price (UZS/mo) | AI Requests/mo |
|------|----------------|----------------|
| Free | 0 | 3 |
| Premium | 50,000 | 50 |
| Elite | 85,000 | 100 |

Mock tests are **unlimited** for all tiers. Promocodes apply percent discounts dynamically.

---

## 🗂️ Project Structure

```
src/
├── pages/           # Route components (Landing, Dashboard, Learning hub, Admin, etc.)
├── components/      # Shared UI (board widgets, learning runners, landing sections)
├── hooks/           # Data hooks (useCollegeBoard, useMockTests, useProfile, ...)
├── lib/             # Auth, utilities, season theme, board helpers
├── integrations/    # Supabase client + generated types (auto-managed)
└── i18n/            # Uzbek locale

supabase/
├── functions/       # Edge functions (ai-tutor, collegeboard-proxy, generate-ielts-test, ...)
└── migrations/      # SQL schema migrations
```

---

## 🚀 Development

```sh
# Install
npm i

# Run dev server (port 8080 via Vite)
npm run dev

# Type check + build
npm run build

# Tests
npx vitest run
```

Edge functions deploy automatically on push — no manual deployment needed.

---

## 🔐 Security Highlights

- **RLS everywhere** — all user-scoped tables enforce row-level security
- **User roles** in separate `user_roles` table with `has_role()` security-definer function (no role escalation)
- **AI usage** tracked server-side via `increment_usage` RPC (cannot be bypassed client-side)
- **Email allowlist** restricts signups to trusted providers
- **Source protection**: F12, right-click, and Ctrl+U blocked in production

---

## 📚 Memory & Documentation

Project decisions, conventions, and feature specs live in `mem://` files. Always-in-context memories include:
- Design identity (`mem://design/style/edupath-identity-v3`)
- Microinteraction vocabulary (`mem://design/motion/microinteraction-vocabulary`)
- AI model orchestration, security policies, decommissioned features, and ~80 more.

---

## 📜 License

Proprietary. All rights reserved © EduPath.
