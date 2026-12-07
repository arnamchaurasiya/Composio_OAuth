# OAuth Readiness Hub

A focused tool that helps AI agent builders understand how hard it is to set up and get a provider OAuth app approved—before they start building.

Developers can browse pre-verified app guides or submit any unfamiliar app name or URL. A live AI agent investigates the app's documentation and OAuth discovery endpoints in real time and generates a shareable, step-by-step guide.

---

## Why This Approach (Key Product Decisions)

1. **Framed around Composio Managed Auth vs. Custom OAuth**
   Developers often don't need a custom OAuth app on day one. Every guide starts with when **Composio Managed Auth** is enough (fast start, pre-verified) versus when a **Custom OAuth App** is worth the effort (custom branding, custom scopes, dedicated rate limits).

2. **Clear Agent vs. Human Split (No Fake Automation)**
   Instead of pretending an agent can click through 2FA-protected consoles or record review videos, every guide separates **What an Agent Can Do** (scope mapping, callback config, endpoint discovery, token checks) from **Where You Must Take Over** (account login, copying secrets, domain verification, app review submission).

3. **Honest Evidence Over Confident Guessing**
   The live agent (`src/lib/agent.ts`) is capped at 5 tool calls (`search_and_fetch_docs` + `probe_oauth_discovery`) and can only mark a claim `verified` if it came from a URL observed during that run. Anything behind a login wall is explicitly tagged `unverified` or `estimated`.

4. **Simple, Repeatable System (Zero Over-Engineering)**
   - **5 varied seed apps** (`GitHub`, `Linear`, `Slack`, `Notion`, `Google/Gmail`) represent the Easy -> Medium -> Hard spectrum of the 100-app goal.
   - **Live agent runs** write into the exact same 2-table schema (`guides` + `investigation_runs`), so every investigated app becomes a permanent, shareable URL (`/guides/[slug]`) with one-click **Copy Link** and **Copy MD**.

---

## What Was Tested & Verified

- **Curated Library (`src/db/seed.ts`):**
  Checked all 5 seed guides against official provider documentation:
  - **GitHub & Linear (Easy):** Instant setup, no review; verified single-callback limitation (GitHub) and 24-hour token expiry + `Public` toggle (Linear).
  - **Slack & Notion (Medium):** Verified Slack OAuth v2 bot vs. user scopes + App Directory review criteria, and Notion's HTTP Basic Auth token exchange requirement.
  - **Google / Gmail (Hard):** Verified OIDC discovery (`accounts.google.com/.well-known/openid-configuration`), Restricted Scope rules, 100-user Testing cap, 7-day Testing refresh token expiry, and CASA Tier 2/3 requirements.
- **Live Agent Flow (`POST /api/investigate`):**
  Tested end-to-end on `"Cal.com"`: the agent searched and fetched `developer.cal.com/api-reference/authentication` and `developer.cal.com/docs/llms.txt`, probed `https://cal.com/.well-known/*`, validated the output with Zod, and saved `/guides/cal-com` in ~10.5s.
- **What Could Not Be Verified:**
  Exact third-party CASA Tier 2 lab pricing/turnaround and Notion public marketplace review wait times require logged-in portal access or quote requests, so they are explicitly marked `unverified` in the guides.

---

## Setup Instructions

### Prerequisites
- Node.js 20+ and npm
- A `GEMINI_API_KEY` (for live app investigations)
- *(Optional)* A `TAVILY_API_KEY` — if omitted, search falls back to DuckDuckGo HTML + direct page fetching

### Run Locally
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY to .env

# 3. Create local SQLite database (data/oauth-guides.db)
npm run db:push

# 4. Seed the 5 varied OAuth guides
npm run db:seed

# 5. Start the app
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### Production Deployment (Vercel + Turso)
Set `DATABASE_URL` (`libsql://...`), `DATABASE_AUTH_TOKEN`, and `GEMINI_API_KEY` in your hosting environment, then run `npm run db:push` and `npm run db:seed` against your Turso database.

---

## Limitations

- **Login-Gated Portals:** The agent cannot sign into provider developer dashboards (2FA/accounts), so console-only settings are flagged `unverified` for a human to confirm.
- **Search Fallback:** Without `TAVILY_API_KEY`, the DuckDuckGo HTML fallback can be rate-limited or blocked by JS-rendered doc sites.
- **Demo Scope:** Seeded with 5 varied apps rather than all 100; the live agent generates missing apps on demand.
- **Rate Limiting:** `POST /api/investigate` uses an in-memory `10 req/min/IP` limiter, which resets across serverless cold starts.
