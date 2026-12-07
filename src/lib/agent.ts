import { guidePayloadSchema, type GuidePayload, type InvestigationStepLog } from "./schema";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const MAX_TOOL_CALLS = 5;
const FETCH_TIMEOUT_MS = 5000;

export type AgentProgressEvent = {
  step: "searching" | "probing" | "synthesizing";
  message: string;
  tool?: string;
  url?: string;
};

interface ToolResult {
  tool: string;
  observedUrls: string[];
  data: unknown;
}

function slugify(input: string): string {
  const cleaned = input
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "custom-app";
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchTextSafe(
  url: string,
  maxChars = 5500
): Promise<{ ok: boolean; status: number; finalUrl: string; text: string }> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "OAuthReadinessAgent/1.0 (+https://composio.dev)",
        Accept: "text/html,application/json,text/plain;q=0.9,*/*;q=0.8",
      },
      redirect: "follow",
    });
    const raw = await res.text();
    const contentType = res.headers.get("content-type") || "";
    const text = contentType.includes("json")
      ? raw.slice(0, maxChars)
      : stripHtml(raw).slice(0, maxChars);
    return { ok: res.ok, status: res.status, finalUrl: res.url || url, text };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      finalUrl: url,
      text: err instanceof Error ? err.message : "Fetch failed",
    };
  }
}

async function searchDuckDuckGo(
  query: string
): Promise<Array<{ title: string; url: string; snippet: string }>> {
  const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  try {
    const res = await fetch(searchUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
    if (!res.ok) return [];
    const html = await res.text();

    const results: Array<{ title: string; url: string; snippet: string }> = [];
    const linkRegex =
      /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let match: RegExpExecArray | null;

    while ((match = linkRegex.exec(html)) !== null && results.length < 4) {
      let href = match[1];
      const title = stripHtml(match[2]);
      if (href.includes("uddg=")) {
        const uddg = new URLSearchParams(href.split("?")[1] || "").get("uddg");
        if (uddg) href = uddg;
      }
      if (href.startsWith("http")) {
        results.push({ title, url: href, snippet: "" });
      }
    }
    return results;
  } catch {
    return [];
  }
}

/**
 * Tool 1: search_and_fetch_docs
 * Uses Tavily if TAVILY_API_KEY is set, otherwise DuckDuckGo HTML + direct page fetch.
 */
async function searchAndFetchDocs(queryOrUrl: string): Promise<ToolResult> {
  const observedUrls: string[] = [];

  if (/^https?:\/\//i.test(queryOrUrl.trim())) {
    const targetUrl = queryOrUrl.trim();
    const page = await fetchTextSafe(targetUrl);
    if (page.ok) observedUrls.push(page.finalUrl);
    return {
      tool: "search_and_fetch_docs",
      observedUrls,
      data: {
        mode: "direct_fetch",
        url: page.finalUrl,
        ok: page.ok,
        status: page.status,
        content: page.text,
      },
    };
  }

  const tavilyKey = process.env.TAVILY_API_KEY?.trim();
  if (tavilyKey) {
    try {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: tavilyKey,
          query: queryOrUrl,
          max_results: 4,
          include_raw_content: false,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          results?: Array<{ title: string; url: string; content: string }>;
        };
        const items = (json.results || []).slice(0, 4);
        for (const item of items) {
          if (item.url) observedUrls.push(item.url);
        }
        return {
          tool: "search_and_fetch_docs",
          observedUrls,
          data: { mode: "tavily", results: items },
        };
      }
    } catch {
      // Fall through to DuckDuckGo fallback
    }
  }

  const hits = await searchDuckDuckGo(queryOrUrl);
  const fetched = await Promise.all(
    hits.slice(0, 3).map(async (hit) => {
      const page = await fetchTextSafe(hit.url, 4000);
      if (page.ok) observedUrls.push(page.finalUrl);
      return {
        title: hit.title,
        url: page.finalUrl,
        ok: page.ok,
        status: page.status,
        content: page.ok ? page.text : `Could not fetch (${page.status})`,
      };
    })
  );

  return {
    tool: "search_and_fetch_docs",
    observedUrls,
    data: { mode: "web_search_fetch", results: fetched },
  };
}

/**
 * Tool 2: probe_oauth_discovery
 * Hits /.well-known/oauth-authorization-server and /.well-known/openid-configuration
 * with a 5s timeout and graceful 404 fallback.
 */
async function probeOAuthDiscovery(domainOrUrl: string): Promise<ToolResult> {
  const observedUrls: string[] = [];
  let origin: string;

  try {
    const normalized = /^https?:\/\//i.test(domainOrUrl)
      ? domainOrUrl
      : `https://${domainOrUrl.replace(/^www\./i, "")}`;
    origin = new URL(normalized).origin;
  } catch {
    return {
      tool: "probe_oauth_discovery",
      observedUrls: [],
      data: { error: `Invalid domain or URL: ${domainOrUrl}` },
    };
  }

  const paths = [
    "/.well-known/oauth-authorization-server",
    "/.well-known/openid-configuration",
  ];

  const probedEndpoints = await Promise.all(
    paths.map(async (p) => {
      const endpointUrl = `${origin}${p}`;
      try {
        const res = await fetch(endpointUrl, {
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          headers: { Accept: "application/json" },
        });
        if (!res.ok) {
          return {
            url: endpointUrl,
            ok: false,
            status: res.status,
            metadataSummary: `HTTP ${res.status} (no public discovery metadata at this path)`,
          };
        }
        const json = (await res.json()) as Record<string, unknown>;
        observedUrls.push(endpointUrl);
        return {
          url: endpointUrl,
          ok: true,
          status: res.status,
          metadataSummary: {
            issuer: json.issuer ?? null,
            authorization_endpoint: json.authorization_endpoint ?? null,
            token_endpoint: json.token_endpoint ?? null,
            scopes_supported: Array.isArray(json.scopes_supported)
              ? json.scopes_supported.slice(0, 15)
              : null,
            grant_types_supported: json.grant_types_supported ?? null,
          },
        };
      } catch (err) {
        return {
          url: endpointUrl,
          ok: false,
          status: 0,
          metadataSummary:
            err instanceof Error ? err.message : "Probe timed out or failed",
        };
      }
    })
  );

  return {
    tool: "probe_oauth_discovery",
    observedUrls,
    data: { origin, probedEndpoints },
  };
}

const TOOL_DECLARATIONS = [
  {
    functionDeclarations: [
      {
        name: "search_and_fetch_docs",
        description:
          "Search for official OAuth/developer documentation or fetch a specific documentation URL directly. Use this to verify developer portal URLs, redirect URI rules, scopes, approval requirements, and token behavior.",
        parameters: {
          type: "OBJECT",
          properties: {
            queryOrUrl: {
              type: "STRING",
              description:
                "Either a search query (e.g. 'Cal.com OAuth 2.0 developer docs') or a direct https:// URL to fetch.",
            },
          },
          required: ["queryOrUrl"],
        },
      },
      {
        name: "probe_oauth_discovery",
        description:
          "Probe a provider's domain for standard OAuth/OIDC discovery metadata (/.well-known/oauth-authorization-server and /.well-known/openid-configuration). Returns graceful 404 if not published.",
        parameters: {
          type: "OBJECT",
          properties: {
            domainOrUrl: {
              type: "STRING",
              description:
                "The provider's domain or URL, e.g. 'https://cal.com' or 'api.cal.com'.",
            },
          },
          required: ["domainOrUrl"],
        },
      },
    ],
  },
];

const SYSTEM_PROMPT = `You are an OAuth Readiness & Integration Research Agent for AI agent builders (like Composio developers).
Your job is to investigate a target app or URL using the provided tools and produce an honest, actionable OAuth setup & readiness guide.

STRICT EVIDENCE RULES:
1. You have a maximum of ${MAX_TOOL_CALLS} tool calls. Start by searching for official OAuth documentation AND probing OAuth discovery if you know the domain.
2. NEVER fabricate or guess URLs. In your final \`evidence\` array, every \`sourceUrl\` MUST be either \`null\` or an exact URL observed in your tool outputs during this run.
3. If details (e.g. exact developer console steps, paid tier gates, or review SLAs) are behind a login wall or could not be verified from fetched docs, mark that evidence item as \`"unverified"\` with \`sourceUrl: null\` and add the check to \`agentVsHuman.humanMustDo\`.
4. Never output fake API keys, client IDs, or client secrets.
5. Include a clear \`composioManagedNote\` explaining whether a developer should start with Composio Managed Auth vs. building a Custom OAuth App for this provider.

When you have gathered enough evidence, return ONLY a valid JSON object matching this exact structure (no markdown fences):
{
  "slug": "lowercase-hyphen-slug",
  "appName": "Display Name",
  "websiteUrl": "https://... or null",
  "developerPortalUrl": "https://... or null",
  "difficulty": "easy" | "medium" | "hard",
  "setupTimeEstimate": "e.g. ~15 mins",
  "approvalWaitEstimate": "e.g. Instant (No review) or 1-2 weeks",
  "approvalRequired": boolean,
  "composioManagedNote": "string",
  "summary": "1-2 sentence developer takeaway",
  "requirements": {
    "accountTier": "string",
    "redirectUriRules": "string",
    "scopeNotes": "string",
    "tokenQuirks": "string",
    "blockers": [
      { "title": "string", "description": "string", "remediation": "string" }
    ]
  },
  "steps": [
    { "order": 1, "title": "string", "detail": "string", "owner": "agent" | "human" }
  ],
  "agentVsHuman": {
    "agentCanDo": ["string"],
    "humanMustDo": ["string"]
  },
  "evidence": [
    { "claim": "string", "sourceUrl": "https://... or null", "status": "verified" | "estimated" | "unverified", "checkedAt": "ISO-8601 string" }
  ],
  "sourceType": "agent_generated"
}`;

interface GeminiPart {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: unknown };
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { role: string; parts?: GeminiPart[] };
  }>;
  error?: { message: string; code?: number };
}

async function callGemini(
  apiKey: string,
  contents: Array<{ role: string; parts: GeminiPart[] }>,
  requireJson = false
): Promise<GeminiResponse> {
  const models = [
    GEMINI_MODEL,
    process.env.GEMINI_FALLBACK_MODEL || "gemini-3-flash-preview",
  ].filter((m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx);

  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents,
    tools: TOOL_DECLARATIONS,
    generationConfig: {
      temperature: 0.2,
      ...(requireJson ? { responseMimeType: "application/json" } : {}),
    },
  };

  let lastError = "Gemini API request failed";

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(url, {
        method: "POST",
        signal: AbortSignal.timeout(25000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = (await res.json()) as GeminiResponse;
      if (res.ok) {
        return data;
      }

      lastError = data.error?.message || `Gemini API HTTP ${res.status}`;
      const isTransient =
        res.status === 429 || res.status === 500 || res.status === 503;

      if (!isTransient) {
        break;
      }

      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
  }

  throw new Error(lastError);
}

function sanitizeJsonControlChars(input: string): string {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const code = input.charCodeAt(i);

    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
      } else if (ch === "\\") {
        out += ch;
        escaped = true;
      } else if (ch === '"') {
        out += ch;
        inString = false;
      } else if (code < 0x20) {
        if (ch === "\n") out += "\\n";
        else if (ch === "\r") out += "\\r";
        else if (ch === "\t") out += "\\t";
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') {
        inString = true;
      }
      out += ch;
    }
  }
  return out;
}

function extractJsonObject(raw: string): unknown {
  let trimmed = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    trimmed = trimmed.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return JSON.parse(sanitizeJsonControlChars(trimmed));
  }
}

export async function runInvestigationAgent(
  query: string,
  onProgress: (event: AgentProgressEvent) => void
): Promise<{
  guide: GuidePayload;
  logs: InvestigationStepLog[];
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it to .env to run live investigations."
    );
  }

  const logs: InvestigationStepLog[] = [];
  const observedUrls = new Set<string>();

  const recordLog = (event: AgentProgressEvent) => {
    logs.push({
      step: event.step,
      message: event.message,
      timestamp: new Date().toISOString(),
      tool: event.tool,
      url: event.url,
    });
    onProgress(event);
  };

  const contents: Array<{ role: string; parts: GeminiPart[] }> = [
    {
      role: "user",
      parts: [
        {
          text: `Investigate OAuth app setup & approval readiness for: "${query}". Current ISO timestamp: ${new Date().toISOString()}.`,
        },
      ],
    },
  ];

  let toolCallsUsed = 0;
  let finalRawText: string | null = null;

  recordLog({
    step: "searching",
    message: `Starting OAuth investigation for "${query}"...`,
  });

  for (let turn = 0; turn < MAX_TOOL_CALLS + 2; turn++) {
    const forceFinalJson = toolCallsUsed >= MAX_TOOL_CALLS;
    const response = await callGemini(apiKey, contents, forceFinalJson);
    const parts = response.candidates?.[0]?.content?.parts ?? [];

    const functionCalls = parts.filter((p) => p.functionCall);
    const textParts = parts
      .map((p) => p.text)
      .filter((t): t is string => Boolean(t));

    if (functionCalls.length === 0 || forceFinalJson) {
      if (textParts.length > 0) {
        finalRawText = textParts.join("\n");
        break;
      }
      if (forceFinalJson) {
        contents.push({
          role: "user",
          parts: [
            {
              text: "Tool budget reached. Return the final JSON guide now based only on what you observed.",
            },
          ],
        });
        continue;
      }
    }

    contents.push({ role: "model", parts });

    const functionResponses: GeminiPart[] = [];
    for (const part of functionCalls) {
      if (toolCallsUsed >= MAX_TOOL_CALLS) break;
      const call = part.functionCall!;
      toolCallsUsed++;

      if (call.name === "search_and_fetch_docs") {
        const q = String(call.args?.queryOrUrl ?? query);
        recordLog({
          step: "searching",
          message: `Searching & fetching OAuth docs: "${q}"`,
          tool: call.name,
        });
        const result = await searchAndFetchDocs(q);
        result.observedUrls.forEach((u) => observedUrls.add(u));
        functionResponses.push({
          functionResponse: { name: call.name, response: result.data },
        });
      } else if (call.name === "probe_oauth_discovery") {
        const domain = String(call.args?.domainOrUrl ?? query);
        recordLog({
          step: "probing",
          message: `Probing OAuth/OIDC discovery endpoints on ${domain}...`,
          tool: call.name,
          url: domain,
        });
        const result = await probeOAuthDiscovery(domain);
        result.observedUrls.forEach((u) => observedUrls.add(u));
        functionResponses.push({
          functionResponse: { name: call.name, response: result.data },
        });
      }
    }

    if (functionResponses.length > 0) {
      contents.push({ role: "user", parts: functionResponses });
    }
  }

  if (!finalRawText) {
    throw new Error("Agent did not return a structured guide.");
  }

  recordLog({
    step: "synthesizing",
    message: "Validating guide structure and evidence citations...",
  });

  const parsedRaw = extractJsonObject(finalRawText) as Record<string, unknown>;
  const nowIso = new Date().toISOString();

  // Enforce guardrails: only allow sourceUrls observed in tool outputs,
  // and force sourceType = "agent_generated" and a clean slug.
  const rawEvidence = Array.isArray(parsedRaw.evidence)
    ? (parsedRaw.evidence as Array<Record<string, unknown>>)
    : [];

  const sanitizedEvidence = rawEvidence.map((item) => {
    const url = typeof item.sourceUrl === "string" ? item.sourceUrl : null;
    const isObserved = url !== null && observedUrls.has(url);
    return {
      claim: String(item.claim || "OAuth behavior noted during investigation"),
      sourceUrl: isObserved ? url : null,
      status: isObserved
        ? item.status === "estimated"
          ? "estimated"
          : "verified"
        : item.status === "verified"
          ? "estimated"
          : item.status || "unverified",
      checkedAt: typeof item.checkedAt === "string" ? item.checkedAt : nowIso,
    };
  });

  const normalizedPayload = {
    ...parsedRaw,
    slug: slugify(String(parsedRaw.slug || query)),
    sourceType: "agent_generated" as const,
    evidence:
      sanitizedEvidence.length > 0
        ? sanitizedEvidence
        : [
            {
              claim: `Live investigation completed for "${query}" with limited public documentation.`,
              sourceUrl: null,
              status: "unverified" as const,
              checkedAt: nowIso,
            },
          ],
  };

  const validated = guidePayloadSchema.parse(normalizedPayload);
  return { guide: validated, logs };
}
