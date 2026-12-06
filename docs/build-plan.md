# Build Plan — OAuth Readiness & Setup Guide Platform

**Target Budget:** 6–8 hours  
**Goal:** Ship a focused, working web app where developers can browse pre-verified OAuth setup guides (representing a 100-app library) and submit any unfamiliar app name/URL for a live AI agent to investigate and generate a shareable, evidence-backed guide.

---

## 1. Core Product Framing (The APM Angle)

At Composio, developers start with **Managed Auth** (instant, shared OAuth app) and hit a wall when they need **Custom Auth** (own branding, custom scopes, higher rate limits) or an **unsupported app**. Today, figuring out how hard an OAuth setup will be requires piecing together scattered docs—only to discover *weeks later* that Google requires a CASA security audit or Slack requires App Directory review.

**Our Wedge:** Give developers a **pre-flight OAuth readiness & execution guide** before they commit, paired with a **live investigation agent** that separates what an agent can verify/automate from what a human must do in the provider console.

---

## 2. Scope Boundaries

### In Scope (Demo-Ready Slice)
- **Curated Library (5 varied apps)** representing the 100-app catalog taxonomy:
  1. **GitHub** — *Easy / Instant* (~10 min, no review)
  2. **Linear** — *Easy / Instant* (~10 min, no review, clear scopes)
  3. **Slack** — *Medium / Gotchas* (~30 min dev, 1–2 weeks if public App Directory distribution; bot vs. user scopes)
  4. **Notion** — *Medium / Gotchas* (~20 min internal, review required for public integration)
  5. **Google (Gmail / Workspace)** — *Hard / Gated* (weeks; restricted scopes trigger OAuth verification + CASA Tier 2/3 audit, 100-user test cap)
- **Live Agent Investigation Flow:** Submit an app name or URL -> stream agent research steps in real time -> save & open a shareable guide (`/guides/[slug]`).
- **Evidence & Honesty Layer:** Every guide explicitly tags findings as `Verified` (observed in live docs/endpoints), `Estimated` (derived from provider tier), or `Unverified` (behind login wall / requires console access).
- **Agent vs. Human Split + Blocker Playbook:** Clear handoff table and actionable next steps when stuck.
- **Shareability:** Clean permalink (`/guides/[slug]`) + one-click **Copy as Markdown**.

### Out of Scope (Explicitly Cut)
- All 100 guides (5 varied apps + live generator proves the system).
- User authentication / accounts / teams.
- Automated browser login into provider consoles (credentials stay out; agent stops at login walls and hands off cleanly).
- Paid tiers, analytics dashboards, or multi-tenant workspaces.

---

## 3. Time-Boxed Execution Plan (7 Hours)

| Phase | Time | Deliverable | Done Criteria |
| :--- | :--- | :--- | :--- |
| **1. Scaffold & Data** | 1.0 hr | Next.js + Tailwind + SQLite/Drizzle setup; DB schema + seed script | `npm run dev` boots; 5 seeded guides load from DB |
| **2. Seed Content & Verification** | 1.5 hr | Manually + agent-verify the 5 seed apps against real provider docs | Each seed guide has real URLs, accurate review timelines, gotchas, and source citations |
| **3. Live Agent Pipeline** | 2.0 hr | `/api/investigate` SSE endpoint + 2-tool agent (`search/fetch` + `probe_oauth_metadata`) + Zod output parser | Submitting `"Figma"` or `"https://cal.com"` streams progress and persists a valid guide |
| **4. Frontend & Shareable Guide** | 1.5 hr | Home (Library + Search + Live Submit), Guide Detail (`/guides/[slug]`), Copy Markdown | Clean, developer-first UI; mobile-friendly; zero broken links |
| **5. QA, Verification & README** | 1.0 hr | Test 2–3 unfamiliar apps live; document verified vs. unverified findings; deploy + README | Live URL works; repo has setup steps, key decisions, and honest limitations |

---

## 4. Verification & Demo Checklist
Before submitting:
- [ ] All 5 seed apps render with accurate Composio Managed Auth vs. Custom OAuth context.
- [ ] Live generation works end-to-end on at least 2 unfamiliar apps (e.g., `Cal.com`, `Figma`, `Airtable`) without crashing.
- [ ] If a provider blocks scraping or hides setup behind login, the agent marks those steps `Unverified` instead of hallucinating.
- [ ] No API keys or OAuth secrets committed (`.env.example` only).
- [ ] `README.md` documents: setup instructions, key product decisions, what was tested against real sources, and known limitations.
