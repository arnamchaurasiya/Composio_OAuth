# Quick UI Layout Spec

**Design Direction:** Developer-first, high-signal, documentation-grade clarity (clean neutral surfaces, crisp borders, monospace accents for URLs/endpoints, semantic status pills). No marketing fluff, no dashboards.

**Core Principle:** A developer should understand **Difficulty + Time/Wait + Next Step** within 5 seconds of landing on any guide.

---

## 1. Visual Tokens (Tailwind Defaults)
- **Canvas:** `bg-slate-50` (light) / `bg-white` cards with `border-slate-200`.
- **Primary Action:** `bg-slate-900 text-white hover:bg-slate-800`
- **Difficulty & Evidence Badges:**
  - `Easy` / `Verified`: `bg-emerald-50 text-emerald-700 border-emerald-200`
  - `Medium` / `Estimated`: `bg-amber-50 text-amber-700 border-amber-200`
  - `Hard` / `Unverified`: `bg-rose-50 text-rose-700 border-rose-200`
  - `Agent` badge: `bg-indigo-50 text-indigo-700` | `Human` badge: `bg-slate-100 text-slate-700`

---

## 2. Screen 1: Home — Library + Live Agent Submit (`/`)

```
+-----------------------------------------------------------------------+
|  OAuth Readiness Hub                              [100-App Library]   |
|  Know setup effort, approval wait & blockers before you integrate.    |
+-----------------------------------------------------------------------+
|                                                                       |
|  [ Enter app name or URL (e.g. "Figma", "https://cal.com") ] [Investigate]
|   └─ (When running) Live SSE Progress Box:                            |
|      [✓] Searching official OAuth docs for Cal.com...                 |
|      [●] Probing /.well-known/oauth-authorization-server...           |
|      [ ] Structuring steps & evidence...                              |
|                                                                       |
+-----------------------------------------------------------------------+
|  [Search library...]   Difficulty: [All] [Easy] [Med] [Hard]          |
|                        Approval:   [All] [Instant] [Review Req.]      |
+-----------------------------------------------------------------------+
|  +-------------------------+  +-------------------------+             |
|  | GitHub           [Easy] |  | Slack          [Medium] |             |
|  | Setup: ~10m | Wait: 0   |  | Setup: ~30m | Wait: 1-2w|             |
|  | Instant OAuth app; no   |  | Granular bot/user scopes|             |
|  | review for standard use |  | Public dir needs review |             |
|  | [Curated]    View ->    |  | [Curated]    View ->    |             |
|  +-------------------------+  +-------------------------+             |
|  +-------------------------+  +-------------------------+             |
|  | Google (Gmail)   [Hard] |  | Linear           [Easy] |             |
|  | Setup: 2-4h | Wait: 2-6w|  | Setup: ~10m | Wait: 0   |             |
|  | Restricted scopes need  |  | Fast setup; clean OAuth |             |
|  | CASA Tier 2/3 audit.    |  | 2.0 flow, no review.    |             |
|  | [Curated]    View ->    |  | [Curated]    View ->    |             |
|  +-------------------------+  +-------------------------+             |
+-----------------------------------------------------------------------+
```

### Key Interactions
- **Live Submit Bar:** Pressing `Investigate` disables the button, opens an inline **Live Agent Progress** card right below the input, streams SSE steps in real time, and auto-navigates (or shows a prominent `Open Guide ->` button) on completion.
- **Zero-Friction Triage:** Every card shows Setup Time + Approval Wait side-by-side so developers can compare effort at a glance.

---

## 3. Screen 2: Shareable Guide Detail (`/guides/[slug]`)

Single-column reading layout (`max-w-4xl mx-auto`), sticky top action bar for sharing.

```
+-----------------------------------------------------------------------+
|  <- Back to Library      /guides/google-gmail   [Copy Link] [Copy MD] |
+-----------------------------------------------------------------------+
|  Google (Gmail)   [Hard]  [Approval Required]  [Curated / Verified]   |
|  "Instant for 100 test users; production Gmail requires CASA audit."  |
|  Developer Portal: console.cloud.google.com  [Open Console ↗]         |
|                                                                       |
|  +------------------+ +------------------+ +------------------------+ |
|  | Active Setup     | | Approval Wait    | | Composio Managed Auth  | |
|  | 2–4 hours        | | 2–6 weeks        | | Use Managed for MVP;   | |
|  | (dev + video)    | | (Google + CASA)  | | Custom for white-label | |
|  +------------------+ +------------------+ +------------------------+ |
+-----------------------------------------------------------------------+
|  1. AGENT VS. HUMAN SPLIT (2-Column Card)                             |
|  +-------------------------------+ +--------------------------------+ |
|  | What Agent Can Do             | | Where You Must Take Over       | |
|  | • Extract required scopes     | | • Google Cloud login + billing | |
|  | • Generate redirect URI config| | • Submit OAuth consent video   | |
|  | • Draft privacy policy links  | | • Complete CASA Tier 2 audit   | |
|  +-------------------------------+ +--------------------------------+ |
+-----------------------------------------------------------------------+
|  2. STEP-BY-STEP SETUP & NEXT ACTIONS                                 |
|  [1] Create Google Cloud Project & enable Gmail API        [Human]    |
|  [2] Configure OAuth Consent Screen (External vs Internal) [Human]    |
|  [3] Add Composio/App Redirect URI: `https://...`          [Agent]    |
|  [4] Submit for Verification + CASA (if restricted scopes) [Human]    |
+-----------------------------------------------------------------------+
|  3. REQUIREMENTS, NUANCES & BLOCKER PLAYBOOK                          |
|  • Account/Tier: Google Workspace or free Gmail account               |
|  • Redirect URI: HTTPS required in prod; exact match                  |
|  • Blockers:                                                          |
|    - "App isn't verified" warning -> Cap of 100 test users            |
|    - Restricted scope rejection -> Need YouTube demo video + CASA     |
+-----------------------------------------------------------------------+
|  4. EVIDENCE & WHAT WAS CHECKED                                       |
|  [Verified]   Google OAuth Verification Docs (developers.google.com)  |
|  [Verified]   OIDC Discovery Endpoint (accounts.google.com/.well-known)|
|  [Unverified] Exact CASA vendor pricing (requires portal login)       |
+-----------------------------------------------------------------------+
```

### Key UX Details
- **Copy as Markdown (`Copy MD`):** Copies a clean, self-contained Markdown doc of the entire guide (summary, steps, blockers, evidence) for pasting into Notion, Linear, or Slack.
- **No Hidden Uncertainty:** The **Evidence & What Was Checked** block sits visibly at the bottom (and badge count in the header) so teammates reviewing the shared link immediately trust what is proven vs. what still needs console verification.
