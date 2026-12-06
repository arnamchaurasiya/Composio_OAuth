import { upsertGuide } from "@/lib/guides";
import type { GuidePayload } from "@/lib/schema";

const CHECKED_AT = "2026-12-06T12:00:00Z";

export const SEED_GUIDES: GuidePayload[] = [
  {
    slug: "github",
    appName: "GitHub",
    websiteUrl: "https://github.com",
    developerPortalUrl: "https://github.com/settings/developers",
    difficulty: "easy",
    setupTimeEstimate: "~10 mins",
    approvalWaitEstimate: "Instant (No review)",
    approvalRequired: false,
    composioManagedNote:
      "Composio Managed Auth works out of the box for rapid prototyping. Switch to a Custom OAuth App (or GitHub App) when you want your own brand on the consent screen, custom scopes, or dedicated rate limits.",
    summary:
      "Instant OAuth App creation with zero review gate. Watch out for non-expiring OAuth App tokens vs. fine-grained GitHub Apps.",
    requirements: {
      accountTier: "Free GitHub account (or Organization admin for org-owned apps).",
      redirectUriRules:
        "Exact callback URL match; HTTP localhost allowed for local dev, HTTPS required for production.",
      scopeNotes:
        "Standard OAuth Apps use broad scopes (e.g., `repo` grants full read/write to private repos). Prefer minimal scopes like `read:user` or `public_repo` unless full access is required.",
      tokenQuirks:
        "Classic GitHub OAuth App access tokens do not expire automatically and have no refresh token unless you opt into expiring tokens via a GitHub App.",
      blockers: [
        {
          title: "Organization SAML / OAuth App Access Restrictions",
          description:
            "Enterprise GitHub orgs often block unapproved third-party OAuth Apps from accessing org repositories.",
          remediation:
            "Prompt the connecting user to request Org Owner approval from GitHub Settings -> Applications -> Authorized OAuth Apps.",
        },
        {
          title: "Single Callback URL per OAuth App",
          description:
            "GitHub OAuth Apps only allow one Authorization callback URL (no multi-URL list).",
          remediation:
            "Create separate OAuth Apps for local/staging/production or route through a single central auth callback.",
        },
      ],
    },
    steps: [
      {
        order: 1,
        title: "Open GitHub Developer Settings",
        detail:
          "Sign in to GitHub and navigate to Settings -> Developer settings -> OAuth Apps -> New OAuth App.",
        owner: "human",
      },
      {
        order: 2,
        title: "Prepare App Metadata & Callback URL",
        detail:
          "Fill Application name, Homepage URL, and exact Authorization callback URL (e.g., Composio's callback URI or your `/api/auth/callback/github`).",
        owner: "agent",
      },
      {
        order: 3,
        title: "Generate Client ID & Client Secret",
        detail:
          "Register the app, click 'Generate a new client secret', and store both values securely in your environment or Composio Custom Auth config.",
        owner: "human",
      },
      {
        order: 4,
        title: "Verify Authorization & Token Exchange",
        detail:
          "Test the authorize redirect (`https://github.com/login/oauth/authorize`) and confirm `POST /login/oauth/access_token` returns a valid token.",
        owner: "agent",
      },
    ],
    agentVsHuman: {
      agentCanDo: [
        "Determine minimal required GitHub scopes for your agent's tools",
        "Generate exact callback URL configuration and OAuth authorize/token URLs",
        "Validate token exchange and test API rate-limit headers",
      ],
      humanMustDo: [
        "Sign in to GitHub (2FA required) and register the OAuth App",
        "Copy the Client Secret from the GitHub UI (shown once)",
        "Request org admin approval if targeting SAML-protected enterprise orgs",
      ],
    },
    evidence: [
      {
        claim:
          "GitHub OAuth Apps are created at github.com/settings/developers with a single Authorization callback URL and no app review.",
        sourceUrl:
          "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Classic OAuth App tokens do not expire automatically and act on behalf of the user (5,000 req/hr default user limit).",
        sourceUrl:
          "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Enterprise org OAuth restriction behavior depends on individual target org admin settings.",
        sourceUrl: null,
        status: "estimated",
        checkedAt: CHECKED_AT,
      },
    ],
    sourceType: "curated",
  },
  {
    slug: "linear",
    appName: "Linear",
    websiteUrl: "https://linear.app",
    developerPortalUrl: "https://linear.app/settings/api",
    difficulty: "easy",
    setupTimeEstimate: "~10 mins",
    approvalWaitEstimate: "Instant (No review)",
    approvalRequired: false,
    composioManagedNote:
      "Use Composio Managed Auth to start immediately. Create a Custom OAuth App when you need your own branding on Linear's consent screen or dedicated GraphQL rate limits.",
    summary:
      "Fast, developer-friendly OAuth 2.0 setup with instant public toggle—just remember to implement refresh token rotation.",
    requirements: {
      accountTier:
        "Free Linear workspace; Linear recommends a dedicated workspace for managing shared OAuth apps.",
      redirectUriRules:
        "Multiple callback URLs supported; HTTPS required for non-localhost URLs.",
      scopeNotes:
        "Comma-separated scopes (`read`, `write`, `issues:create`, `comments:create`). Request only what your agent needs.",
      tokenQuirks:
        "Linear access tokens expire (default 24 hours) and require refresh token handling (`grant_type=refresh_token`).",
      blockers: [
        {
          title: "App Restricted to Creator Workspace",
          description:
            "New Linear OAuth apps default to private/internal and fail when external workspaces try to authorize.",
          remediation:
            "Toggle 'Public' ON in the OAuth application settings inside Linear.",
        },
        {
          title: "Token Expiration After 24 Hours",
          description:
            "Integrations that only store `access_token` without handling `refresh_token` break after 1 day.",
          remediation:
            "Use Composio token management or implement refresh token rotation against `https://api.linear.app/oauth/token`.",
        },
      ],
    },
    steps: [
      {
        order: 1,
        title: "Open Linear API Settings",
        detail:
          "Go to Workspace Settings -> Administration -> API -> OAuth applications -> New OAuth application.",
        owner: "human",
      },
      {
        order: 2,
        title: "Configure Callback URLs & Scopes",
        detail:
          "Add your redirect URI(s) and map your agent's actions to Linear scopes (`read`, `write`, `issues:create`).",
        owner: "agent",
      },
      {
        order: 3,
        title: "Enable Public Distribution & Save Credentials",
        detail:
          "Toggle 'Public' if external users will connect their workspaces, then copy Client ID and Client Secret.",
        owner: "human",
      },
      {
        order: 4,
        title: "Test OAuth Flow & Refresh Token",
        detail:
          "Verify authorization against `https://linear.app/oauth/authorize` and confirm refresh token exchange works.",
        owner: "agent",
      },
    ],
    agentVsHuman: {
      agentCanDo: [
        "Map agent capabilities to Linear's comma-separated scopes",
        "Generate authorize URL and GraphQL test query (`viewer { id name }`)",
        "Wire refresh token rotation logic",
      ],
      humanMustDo: [
        "Log into Linear workspace as admin and create the OAuth application",
        "Toggle the Public distribution switch",
        "Copy Client ID / Client Secret into your secrets manager or Composio",
      ],
    },
    evidence: [
      {
        claim:
          "Linear OAuth2 apps are configured under Settings -> Administration -> API -> OAuth applications and support a Public toggle with no formal review wait.",
        sourceUrl: "https://linear.app/developers/oauth-2-0-authentication",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Linear enforces short-lived access tokens with refresh token rotation.",
        sourceUrl: "https://linear.app/developers/oauth-2-0-authentication",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
    ],
    sourceType: "curated",
  },
  {
    slug: "slack",
    appName: "Slack",
    websiteUrl: "https://slack.com",
    developerPortalUrl: "https://api.slack.com/apps",
    difficulty: "medium",
    setupTimeEstimate: "~30–45 mins",
    approvalWaitEstimate: "Instant (internal) / 1–2 weeks (App Directory)",
    approvalRequired: true,
    composioManagedNote:
      "Composio maintains managed Slack apps (Standard vs. Legacy) so you can skip App Directory review during development. Move to Custom OAuth for your own Slack App branding or public Slack Marketplace distribution.",
    summary:
      "Quick to test in your own workspace, but public distribution requires Slack App Directory review with strict scope justification.",
    requirements: {
      accountTier:
        "Free Slack workspace for development; public distribution requires a verified company/app listing and privacy policy.",
      redirectUriRules:
        "HTTPS required for all non-localhost Redirect URLs configured under 'OAuth & Permissions'.",
      scopeNotes:
        "Slack OAuth v2 splits Bot Token Scopes (`scope`) and User Token Scopes (`user_scope`). Over-scoping is the #1 reason for App Directory rejection.",
      tokenQuirks:
        "Token rotation is optional (opt-in); standard bot tokens (`xoxb-`) don't expire unless rotation is enabled or the app is uninstalled.",
      blockers: [
        {
          title: "Slack App Directory Review Rejection",
          description:
            "Reviewers reject apps requesting broad scopes (like `channels:history` or `users:read.email`) without clear user-facing justification.",
          remediation:
            "Audit every scope, remove unused permissions, and write explicit scope-by-scope justification notes + demo video.",
        },
        {
          title: "Workspace Admin Approval Lock",
          description:
            "Enterprise/paid Slack workspaces often restrict app installs to Workspace Admins.",
          remediation:
            "Expect end-users in locked workspaces to submit an 'App Request' to their Slack admin.",
        },
        {
          title: "Not Distributed Flag",
          description:
            "External workspaces cannot install the app until 'Manage Distribution' -> 'Activate Public Distribution' is enabled.",
          remediation:
            "Remove hardcoded workspace tokens and activate Public Distribution in api.slack.com.",
        },
      ],
    },
    steps: [
      {
        order: 1,
        title: "Create Slack App from Manifest or Scratch",
        detail:
          "Visit api.slack.com/apps -> Create New App. You can paste a YAML/JSON App Manifest to pre-configure scopes and redirect URLs.",
        owner: "agent",
      },
      {
        order: 2,
        title: "Configure OAuth v2 Redirect URLs & Scopes",
        detail:
          "Under 'OAuth & Permissions', add your Redirect URL and minimal Bot/User scopes.",
        owner: "human",
      },
      {
        order: 3,
        title: "Activate Public Distribution (If Multi-Tenant)",
        detail:
          "Go to 'Manage Distribution', verify no hardcoded tokens exist, and click 'Activate Public Distribution'.",
        owner: "human",
      },
      {
        order: 4,
        title: "Submit to Slack App Directory (Optional for Public Listing)",
        detail:
          "Prepare privacy policy URL, support email, test account credentials, and scope justifications for Slack review.",
        owner: "human",
      },
    ],
    agentVsHuman: {
      agentCanDo: [
        "Generate a minimal Slack App Manifest (JSON/YAML) with exact Bot vs. User scopes",
        "Draft scope-by-scope justification text for App Directory submission",
        "Verify `oauth.v2.access` token exchange payload",
      ],
      humanMustDo: [
        "Sign in to api.slack.com and create/own the Slack App",
        "Enable Public Distribution and copy Client ID / Client Secret / Signing Secret",
        "Submit App Directory review + respond to Slack reviewer feedback",
      ],
    },
    evidence: [
      {
        claim:
          "Slack OAuth v2 distinguishes Bot (`scope`) and User (`user_scope`) tokens via `slack.com/oauth/v2/authorize` and `oauth.v2.access`.",
        sourceUrl: "https://api.slack.com/authentication/oauth-v2",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Public Slack App Directory submissions require scope justification, privacy/data retention policies, and functional testing by Slack reviewers.",
        sourceUrl: "https://api.slack.com/start/distributing/directory",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Typical App Directory review turnaround is 1–2 weeks depending on scope complexity and revision cycles.",
        sourceUrl: null,
        status: "estimated",
        checkedAt: CHECKED_AT,
      },
    ],
    sourceType: "curated",
  },
  {
    slug: "notion",
    appName: "Notion",
    websiteUrl: "https://www.notion.so",
    developerPortalUrl: "https://www.notion.so/profile/integrations",
    difficulty: "medium",
    setupTimeEstimate: "~20 mins (dev) / review for public",
    approvalWaitEstimate: "Instant (internal) / 3–7 business days (public review)",
    approvalRequired: true,
    composioManagedNote:
      "Composio Managed Auth lets users connect Notion immediately without waiting for Notion's public integration review. Build a Custom OAuth integration if you want your own app name/logo in Notion's page-picker consent screen.",
    summary:
      "Internal integrations are instant, but multi-tenant OAuth requires toggling Public Integration and passing Notion's review for listing.",
    requirements: {
      accountTier:
        "Free Notion account for dev; Workspace Owner role required to create/share integrations in org workspaces.",
      redirectUriRules:
        "HTTPS required for production Redirect URIs; exact match required.",
      scopeNotes:
        "Notion uses coarse capability toggles (Read content, Update content, Insert content, Read user info) rather than granular OAuth scope strings.",
      tokenQuirks:
        "Token exchange uses HTTP Basic Auth (`Authorization: Basic base64(client_id:client_secret)`) to `https://api.notion.com/v1/oauth/token`. Users explicitly pick which pages/databases to share during OAuth.",
      blockers: [
        {
          title: "Missing Basic Auth Header on Token Exchange",
          description:
            "Notion rejects `client_id` / `client_secret` passed only in the JSON body; it requires HTTP Basic Auth.",
          remediation:
            "Send `Authorization: Basic base64(client_id:client_secret)` with `Content-Type: application/json`.",
        },
        {
          title: "Zero Pages Shared by User",
          description:
            "Users can complete OAuth without selecting any pages, resulting in empty search results.",
          remediation:
            "Instruct users in your onboarding UI to select target pages/databases in Notion's consent modal.",
        },
      ],
    },
    steps: [
      {
        order: 1,
        title: "Create Integration in Notion Portal",
        detail:
          "Go to notion.so/profile/integrations -> New integration, select workspace, and choose 'Public' integration type for OAuth.",
        owner: "human",
      },
      {
        order: 2,
        title: "Configure Capabilities & Redirect URI",
        detail:
          "Select minimal Content/User capabilities and enter your Redirect URI, Company Name, Privacy Policy, and Terms URLs.",
        owner: "human",
      },
      {
        order: 3,
        title: "Configure Basic Auth Token Exchange",
        detail:
          "Verify your backend/Composio config uses HTTP Basic Auth against `https://api.notion.com/v1/oauth/token`.",
        owner: "agent",
      },
      {
        order: 4,
        title: "Submit for Public Review (If Listing in Notion Marketplace)",
        detail:
          "Complete Notion's security/UX review checklist if distributing publicly.",
        owner: "human",
      },
    ],
    agentVsHuman: {
      agentCanDo: [
        "Validate HTTP Basic Auth token exchange format and `/v1/search` smoke test",
        "Recommend minimal capability toggles based on agent tools",
        "Draft onboarding copy reminding users to grant page access",
      ],
      humanMustDo: [
        "Log into Notion and create the Public Integration",
        "Provide Privacy Policy / Terms URLs and upload app icon",
        "Copy OAuth Client ID and Client Secret from Notion settings",
      ],
    },
    evidence: [
      {
        claim:
          "Public integrations in Notion require switching from Internal to Public and configuring Redirect URIs + Privacy/Terms URLs.",
        sourceUrl:
          "https://developers.notion.com/docs/authorization#public-integration-auth-flow-set-up",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Notion OAuth token endpoint uses HTTP Basic Auth with `client_id:client_secret`.",
        sourceUrl:
          "https://developers.notion.com/docs/authorization#exchanging-the-grant-for-an-access-token",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Public marketplace review timelines vary (typically 3–7 business days) and are not SLA-guaranteed in public docs.",
        sourceUrl: null,
        status: "unverified",
        checkedAt: CHECKED_AT,
      },
    ],
    sourceType: "curated",
  },
  {
    slug: "google-gmail",
    appName: "Google (Gmail)",
    websiteUrl: "https://mail.google.com",
    developerPortalUrl: "https://console.cloud.google.com/apis/credentials",
    difficulty: "hard",
    setupTimeEstimate: "2–4 hours (dev + video)",
    approvalWaitEstimate: "2–6 weeks (OAuth Verification + CASA)",
    approvalRequired: true,
    composioManagedNote:
      "Strongly consider Composio Managed Auth for Gmail during MVP and early production—Composio has already completed Google verification and CASA compliance. Only build your own Google OAuth App if you require custom branding or dedicated quota and are ready for annual CASA Tier 2/3 security audits.",
    summary:
      "Fast to test with up to 100 test users, but production Gmail scopes are Restricted—requiring Google OAuth verification, a demo video, and an annual CASA security assessment.",
    requirements: {
      accountTier:
        "Google Cloud Project (free tier works for credentials; CASA Tier 2/3 third-party lab assessment can cost $500–$3,000+/yr).",
      redirectUriRules:
        "Authorized redirect URIs must match exactly; HTTPS required for production and verified domain ownership via Google Search Console.",
      scopeNotes:
        "Gmail scopes (`gmail.readonly`, `gmail.modify`, `gmail.send`, `mail.google.com`) are classified as **Restricted Scopes** by Google.",
      tokenQuirks:
        "Refresh tokens are only returned on initial consent when `access_type=offline` and `prompt=consent` are passed. Unverified/testing apps expire refresh tokens after 7 days!",
      blockers: [
        {
          title: "100-User Cap & 'Unverified App' Warning Screen",
          description:
            "Apps in Testing mode are capped at 100 manually allowlisted test users, and External unverified apps show a scary warning.",
          remediation:
            "Add QA emails under OAuth Consent Screen -> Test Users during dev; complete OAuth Verification before launch.",
        },
        {
          title: "CASA Tier 2 / Tier 3 Security Assessment Gate",
          description:
            "Any server-side app accessing Restricted Gmail scopes for >100 external users must pass an annual OWASP ASVS CASA assessment by an authorized lab.",
          remediation:
            "Use Composio Managed Auth, restrict to Internal Google Workspace org-only use, or budget 3–4 weeks for CASA Tier 2 DAST + remediation.",
        },
        {
          title: "7-Day Refresh Token Expiry in Testing Mode",
          description:
            "Google revokes refresh tokens every 7 days while an External OAuth consent screen is in Testing status.",
          remediation:
            "Publish the app (requires verification for sensitive/restricted scopes) or handle re-auth gracefully in staging.",
        },
      ],
    },
    steps: [
      {
        order: 1,
        title: "Create GCP Project & Enable Gmail API",
        detail:
          "In Google Cloud Console, create a project and enable the Gmail API under APIs & Services -> Library.",
        owner: "human",
      },
      {
        order: 2,
        title: "Configure OAuth Consent Screen & Verify Domain",
        detail:
          "Set User Type (External vs. Internal), add app logo/privacy policy, verify domain in Google Search Console, and add test users.",
        owner: "human",
      },
      {
        order: 3,
        title: "Create OAuth 2.0 Client ID & Minimized Scopes",
        detail:
          "Create Web Application credentials with exact Redirect URI and minimum Gmail scopes (`gmail.readonly` instead of `mail.google.com`).",
        owner: "agent",
      },
      {
        order: 4,
        title: "Record Scope Justification Video & Submit Verification",
        detail:
          "Record an unlisted YouTube walkthrough showing the OAuth consent screen, client ID in URL, and exact in-app usage of Gmail data.",
        owner: "human",
      },
      {
        order: 5,
        title: "Complete CASA Tier 2 Security Assessment",
        detail:
          "Engage an authorized CASA assessor for DAST scanning and submit the Letter of Validation to Google Trust & Safety.",
        owner: "human",
      },
    ],
    agentVsHuman: {
      agentCanDo: [
        "Verify OIDC discovery metadata at `accounts.google.com/.well-known/openid-configuration`",
        "Audit requested Gmail scopes to ensure least-privilege (`gmail.readonly` vs `mail.google.com`)",
        "Generate `access_type=offline&prompt=consent` authorization parameters and callback config",
        "Pre-check web app headers/CORS readiness ahead of CASA DAST scan",
      ],
      humanMustDo: [
        "Create Google Cloud project and verify domain ownership in Search Console",
        "Record and upload the YouTube OAuth consent walkthrough video",
        "Fund and complete the third-party CASA Tier 2/3 security audit",
      ],
    },
    evidence: [
      {
        claim:
          "Google OIDC endpoints (`authorization_endpoint`, `token_endpoint`) are published at `https://accounts.google.com/.well-known/openid-configuration`.",
        sourceUrl:
          "https://accounts.google.com/.well-known/openid-configuration",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Gmail API scopes are Restricted Scopes requiring OAuth app verification and annual CASA security assessment for external production apps.",
        sourceUrl:
          "https://developers.google.com/workspace/gmail/api/auth/scopes",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "External apps in Testing status have a 100-user cap and refresh tokens expire after 7 days.",
        sourceUrl: "https://support.google.com/cloud/answer/10311615",
        status: "verified",
        checkedAt: CHECKED_AT,
      },
      {
        claim:
          "Exact third-party CASA Tier 2 lab pricing and queue times require requesting a quote inside an authorized assessor portal.",
        sourceUrl: null,
        status: "unverified",
        checkedAt: CHECKED_AT,
      },
    ],
    sourceType: "curated",
  },
];

async function main() {
  console.log("Seeding 5 OAuth readiness guides...");
  for (const guide of SEED_GUIDES) {
    const saved = await upsertGuide(guide);
    console.log(`  ✓ Upserted ${saved.slug} (${saved.difficulty})`);
  }
  console.log("Seed complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
