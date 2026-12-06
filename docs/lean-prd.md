# Lean PRD — OAuth Readiness & Setup Guide Platform

## 1. Problem & Opportunity
Developers building AI agents want their users to connect third-party apps (GitHub, Slack, Gmail, etc.). While platforms like **Composio Managed Auth** let developers start instantly with a shared OAuth app, production apps often require a **Custom OAuth App** (custom consent-screen branding, custom scopes, dedicated rate limits, or unsupported providers).

Today, developers have no single source of truth for **OAuth readiness**. They waste hours piecing together scattered docs—only to hit surprise blockers like multi-week app reviews, CASA security audits, or workspace admin locks.

**Product Goal:** Give developers an instant, honest, shareable OAuth readiness and setup guide—both from a pre-verified library and via a live research agent for any new app.

---

## 2. Target Persona
- **Primary:** AI Agent Builder / Full-Stack Developer integrating 3rd-party tools (via Composio or custom OAuth).
- **Secondary:** Engineering Lead / PM scoping integration timelines before committing to a sprint.

---

## 3. User Stories

| ID | Story | Acceptance Criteria |
| :--- | :--- | :--- |
| **US-1** | **Lookup & Triage:** As a developer, I want to look up an app and immediately see its difficulty, estimated setup time, and approval wait time so I can scope the work accurately. | Guide displays Difficulty (`Easy`/`Medium`/`Hard`), Active Setup Time, Approval Wait Time, and a 1-line "Managed Auth vs. Custom App" recommendation. |
| **US-2** | **Step-by-Step Execution:** As a developer, I want clear setup steps, exact developer portal URLs, redirect URI rules, and gotchas so I don't miss a critical setting. | Guide lists ordered setup steps, copyable callback URI format, key scopes/nuances, and a "Blocker Playbook" for common rejection/failure reasons. |
| **US-3** | **Agent vs. Human Handoff:** As a developer, I want to know what an AI agent can do for me versus where I must take over (e.g., 2FA, billing, review video) so I don't waste time automating impossible steps. | Guide includes an explicit **Agent vs. Human** split table per phase. |
| **US-4** | **Trust & Evidence:** As a developer, I want to see which facts were verified from live sources vs. inferred/unverified so I know what to double-check. | Every guide shows an Evidence section with source URLs and status badges (`Verified`, `Estimated`, `Unverified`). |
| **US-5** | **Live App Investigation:** As a developer, I want to enter any unfamiliar app name or website URL and watch an agent investigate it and generate a guide in real time. | Submitting an app streams live research steps, saves the generated guide, and opens its shareable URL. |
| **US-6** | **Shareable Output:** As a developer, I want to share a guide with a teammate via URL or Markdown without explaining it. | Every guide has a clean permalink (`/guides/[slug]`) and a **Copy as Markdown** button. |

---

## 4. Functional Requirements

### FR-1: App Library & Search
- Display a searchable, filterable grid of OAuth guides (seeded with 5 varied apps; schema supports 100+).
- Filter by **Difficulty** (`All`, `Easy`, `Medium`, `Hard`) and **Approval Required** (`All`, `Instant`, `Review Required`).
- Each card shows: App Name, Difficulty badge, Setup Time, Approval Wait, and Verification status.

### FR-2: Guide Detail View (`/guides/[slug]`)
Each guide must contain 6 structured sections:
1. **Readiness Summary:** Difficulty, Active Dev Time, Approval Wait Time, Composio Managed Auth note (when to use managed vs. custom).
2. **Requirements & Nuances:** Developer account/paid tier needs, redirect URI constraints, scope sensitivity, token/refresh quirks, sandbox vs. prod.
3. **Agent vs. Human Split:** Clear breakdown of what the agent handled/can prepare vs. where the human must act in the provider console.
4. **Step-by-Step Setup & Next Actions:** Numbered checklist starting from "Where to start" -> "What to do next" -> "Test connection".
5. **Blocker Playbook:** Common blockers (e.g., unverified app cap, missing admin consent, CASA audit) and exact remediation steps.
6. **Evidence & Sources:** Cited URLs, what was tested/fetched, and explicit `Verified` / `Estimated` / `Unverified` tags.

### FR-3: Live Investigation Agent (`POST /api/investigate`)
- Accepts `{ query: string }` (app name or URL, e.g., `"Figma"` or `"https://cal.com"`).
- Streams progress events via Server-Sent Events (SSE) to the UI:
  1. `searching` — Locating official developer & OAuth documentation.
  2. `probing` — Checking OAuth discovery endpoints (`.well-known/oauth-authorization-server` / OIDC) and fetching doc pages.
  3. `synthesizing` — Extracting structured readiness, blockers, and agent/human handoff.
  4. `complete` — Returning the persisted guide slug.
- **Guardrails:**
  - Never fabricate credentials or claim a console step was tested if it wasn't.
  - If docs are behind a login wall or rate-limited, explicitly mark those fields `Unverified` and explain what the user needs to check manually.
  - Deduplicate or allow regenerating existing slugs cleanly.

### FR-4: Share & Export
- Permalink `/guides/[slug]` loads directly from the database (SSR or client fetch).
- **Copy as Markdown** serializes the full guide cleanly for Slack, Notion, or GitHub Issues.

---

## 5. Success Metrics (For Take-Home Evaluation)
1. **Clarity in 10 seconds:** A developer knows difficulty, time/wait, and next step without scrolling endlessly.
2. **Honest Evidence:** Zero hallucinated console URLs or fake guarantees; uncertainty is surfaced explicitly.
3. **Live Agent Reliability:** Unfamiliar apps produce a useful, structured guide in < 30 seconds with visible reasoning steps.
