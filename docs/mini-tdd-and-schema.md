# Mini TDD + Schema + API Documentation

## 1. Architecture & Stack (Zero Over-Engineering)

```
┌──────────────────────────────────────────────────────────┐
│  Next.js 15 App Router (TypeScript + Tailwind CSS)       │
│  ├── /                 Library + Live Submit + SSE Feed  │
│  └── /guides/[slug]    Shareable Guide + Copy Markdown   │
├──────────────────────────────────────────────────────────┤
│  API Routes                                              │
│  ├── GET  /api/guides              List & filter guides  │
│  ├── GET  /api/guides/[slug]       Fetch single guide    │
│  └── POST /api/investigate         SSE live agent run    │
├──────────────────────────────────────────────────────────┤
│  Agent Runner (Single-file ~120 LOC tool loop + Zod)     │
│  ├── Tool 1: search_and_fetch_docs (Tavily/Serper/fetch) │
│  └── Tool 2: probe_oauth_discovery (.well-known / OIDC)  │
├──────────────────────────────────────────────────────────┤
│  SQLite (better-sqlite3 / Drizzle) or LibSQL (Turso)     │
│  └── guides table + investigation_runs table             │
└──────────────────────────────────────────────────────────┘
```

### Why This Stack?
- **Single repo, zero infra overhead:** Runs locally with `npm run dev` (SQLite file `data/oauth-guides.db`) and deploys cleanly to Vercel (swap SQLite URL to Turso/LibSQL via `DATABASE_URL`).
- **No heavy agent frameworks:** A direct LLM tool-calling loop with `zod` schema validation is faster, debuggable, and streams cleanly via standard `ReadableStream` SSE.
- **Real verification primitive:** `probe_oauth_metadata` actually hits `/.well-known/oauth-authorization-server` and `/.well-known/openid-configuration` (when a domain is known) so the agent reports *observed* endpoints rather than guessing.

---

## 2. Database Schema (SQLite / Drizzle ORM)

Only **2 tables** are needed. Complex nested sections are stored as typed JSON columns (validated via Zod on write) so we don't over-normalize into 8 tables.

### Table 1: `guides`
| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | UUID |
| `slug` | `TEXT` | `UNIQUE, NOT NULL` | URL-safe identifier (e.g., `github`, `cal-com`) |
| `app_name` | `TEXT` | `NOT NULL` | Display name (e.g., `GitHub`, `Cal.com`) |
| `website_url` | `TEXT` | `NULLABLE` | Official app/domain URL |
| `developer_portal_url` | `TEXT` | `NULLABLE` | Direct link to OAuth app console |
| `difficulty` | `TEXT` | `NOT NULL` | `'easy' \| 'medium' \| 'hard'` |
| `setup_time_estimate` | `TEXT` | `NOT NULL` | e.g., `'~10 mins'`, `'1-2 hours'` |
| `approval_wait_estimate` | `TEXT` | `NOT NULL` | e.g., `'Instant'`, `'3-5 business days'`, `'2-6 weeks'` |
| `approval_required` | `INTEGER` | `NOT NULL DEFAULT 0` | Boolean (`0` = no review for basic use, `1` = review required) |
| `composio_managed_note` | `TEXT` | `NOT NULL` | When to use Composio Managed Auth vs. Custom OAuth |
| `summary` | `TEXT` | `NOT NULL` | 1–2 sentence developer takeaway |
| `requirements_json` | `TEXT` | `NOT NULL` | JSON: `{ accountTier, redirectUriRules, scopeNotes, tokenQuirks, blockers[] }` |
| `steps_json` | `TEXT` | `NOT NULL` | JSON array: `[{ order, title, detail, owner: 'agent' \| 'human' }]` |
| `agent_vs_human_json` | `TEXT` | `NOT NULL` | JSON: `{ agentCanDo[], humanMustDo[] }` |
| `evidence_json` | `TEXT` | `NOT NULL` | JSON array: `[{ claim, sourceUrl, status: 'verified' \| 'estimated' \| 'unverified', checkedAt }]` |
| `source_type` | `TEXT` | `NOT NULL` | `'curated' \| 'agent_generated'` |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |
| `updated_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

### Table 2: `investigation_runs`
Logs live agent runs for transparency, debugging, and showing what was actually tested.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | UUID |
| `query` | `TEXT` | `NOT NULL` | Raw user input (name or URL) |
| `guide_slug` | `TEXT` | `NULLABLE` | Linked `guides.slug` on completion |
| `status` | `TEXT` | `NOT NULL` | `'running' \| 'completed' \| 'failed'` |
| `steps_log_json` | `TEXT` | `NOT NULL` | JSON array of agent tool calls & observations |
| `duration_ms` | `INTEGER` | `NULLABLE` | Total run duration |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 timestamp |

---

## 3. API Documentation

### `GET /api/guides`
Returns summary cards for the library view.
- **Query Params:**
  - `q` (optional): case-insensitive substring match on `app_name` or `summary`
  - `difficulty` (optional): `easy | medium | hard`
  - `approval` (optional): `instant | review`
- **Response `200 OK`:**
  ```json
  {
    "guides": [
      {
        "slug": "google-gmail",
        "appName": "Google (Gmail)",
        "difficulty": "hard",
        "setupTimeEstimate": "2-4 hours",
        "approvalWaitEstimate": "2-6 weeks (CASA)",
        "approvalRequired": true,
        "sourceType": "curated",
        "summary": "Instant for up to 100 test users; production Gmail scopes require Google verification and CASA Tier 2/3 audit."
      }
    ]
  }
  ```

### `GET /api/guides/[slug]`
Returns the full guide payload for `/guides/[slug]` and Markdown export.
- **Response `200 OK`:** Full parsed `Guide` object (all JSON fields hydrated).
- **Response `404 Not Found`:** `{ "error": "Guide not found" }`

### `POST /api/investigate`
Triggers the live research agent and streams progress via **Server-Sent Events (`text/event-stream`)**.
- **Request Body:**
  ```json
  {
    "query": "Cal.com",
    "forceRefresh": false
  }
  ```
- **Validation:** Reject empty/too-long queries (`400 Bad Request`). Basic rate limit (e.g., max 10 runs/min/IP in-memory) to protect LLM/search credits.
- **SSE Event Stream:**
  ```text
  event: status
  data: {"step":"searching","message":"Searching official OAuth docs for Cal.com..."}

  event: status
  data: {"step":"probing","message":"Checking https://cal.com/.well-known/oauth-authorization-server..."}

  event: status
  data: {"step":"synthesizing","message":"Structuring setup steps, blockers, and evidence tags..."}

  event: complete
  data: {"slug":"cal-com","durationMs":11420}
  ```
- **Error Event:**
  ```text
  event: error
  data: {"message":"Could not locate official OAuth documentation for this input."}
  ```

---

## 4. Agent Design & Guardrails
1. **Max 5 tool calls per run** (keeps latency < 25s and cost predictable).
2. **Evidence Rule in System Prompt:**
   - Every URL cited must come from a tool response in this run.
   - If a developer console requires login to view redirect URI limits or pricing gates, output status `unverified` and place it in `humanMustDo`.
   - Never output placeholder API keys or fake client secrets.
3. **Fallback:** If `.well-known` probe returns 404/timeout (common for non-OIDC providers), log it as an observation and rely on official docs rather than failing the run.
