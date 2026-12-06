# OAuth Readiness Hub

A developer-first OAuth readiness library and live investigation agent built for AI agent builders (e.g., Composio developers). Before writing integration code, developers can check setup effort, approval wait times, common blockers, Composio Managed Auth vs. Custom OAuth tradeoffs, and what an AI agent can automate versus where a human must take over.

---

## Setup Instructions

### Prerequisites
- Node.js 20+ and npm
- A Gemini API key (`GEMINI_API_KEY`) for live app investigations
- *(Optional)* A Tavily API key (`TAVILY_API_KEY`) — if omitted, the agent automatically falls back to DuckDuckGo HTML search + direct page fetching

### Local Setup
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY to .env

# 3. Push Drizzle schema to local SQLite (data/oauth-guides.db)
npm run db:push

# 4. Seed the 5 curated OAuth readiness guides
npm run db:seed

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production / Turso Setup
Set `DATABASE_URL` (e.g., `libsql://your-db.turso.io`) and `DATABASE_AUTH_TOKEN` in your hosting environment.

---

## Key Product & Architecture Decisions

1. **Composio Managed Auth vs. Custom OAuth Framing:**
   Every guide opens with when to use **Composio Managed Auth** (instant start, shared app) versus when a **Custom OAuth App** is worth the setup/review cost (custom consent branding, custom scopes, dedicated rate limits).
2. **Agent vs. Human Split + Honest Evidence:**
   Rather than pretending an agent can click through 2FA-protected developer consoles, each guide separates `agentCanDo` from `humanMustDo` and tags every claim as `verified` (observed in a fetched doc or discovery endpoint), `estimated`, or `unverified` (behind a login wall).
3. **Lightweight 2-Tool Agent Loop (`src/lib/agent.ts`):**
   Uses a direct Gemini (`gemini-3.5-flash-lite`) tool-calling loop capped at 5 tool calls (`search_and_fetch_docs` + `probe_oauth_discovery`) with strict Zod validation (`src/lib/schema.ts`) and SSE streaming (`POST /api/investigate`). No heavy orchestration framework.
4. **2-Table SQLite/LibSQL Schema (`src/db/schema.ts`):**
   `guides` stores structured JSON columns validated by Zod on write; `investigation_runs` logs live agent runs and durations. Zero auth/account overhead.

---

## Verification Log

- **Curated Seed Apps (`src/db/seed.ts`):**
  - Grounded `GitHub`, `Linear`, `Slack`, `Notion`, and `Google (Gmail)` against official developer documentation URLs (OAuth App creation, OAuth v2 bot/user scopes, Notion HTTP Basic Auth token exchange, and Google Restricted Scopes + CASA Tier 2/3 requirements).
  - *Not verified inside live logged-in provider consoles:* Exact third-party CASA Tier 2 lab pricing/turnaround and Notion public marketplace review queue times (explicitly tagged `unverified` in the guides).
- **Live Agent Investigation (`POST /api/investigate`):**
  - Tested live against `"Cal.com"`: the agent searched and fetched `developer.cal.com/api-reference/authentication` and `developer.cal.com/docs/llms.txt`, probed `https://cal.com/.well-known/*`, validated the Zod schema, persisted `/guides/cal-com`, and streamed completion via SSE in ~10.5s.
- **API & UI Checks:**
  - Verified `GET /api/guides`, `GET /api/guides/google-gmail`, `/`, `/guides/google-gmail`, and `/guides/cal-com` all return `200 OK` with hydrated data.

---

## Limitations

- **Login-Gated Console Details:** The live agent cannot log into provider developer portals (2FA/accounts); console-only settings (e.g., exact paid-tier gates or private review SLAs) are flagged `unverified` for human confirmation.
- **Search Fallback:** Without `TAVILY_API_KEY`, the DuckDuckGo HTML + direct `fetch` fallback may be rate-limited or blocked by JS-rendered doc sites.
- **In-Memory Rate Limiting:** `POST /api/investigate` uses an in-memory `10 req/min/IP` limiter, which resets across serverless cold starts.
- **5-App Demo Library:** Seeded with 5 varied apps (`GitHub`, `Linear`, `Slack`, `Notion`, `Google/Gmail`) rather than all 100 apps; the live agent fills in any missing provider on demand.
