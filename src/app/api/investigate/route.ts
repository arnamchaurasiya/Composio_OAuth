import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { guides, investigationRuns } from "@/db/schema";
import { runInvestigationAgent } from "@/lib/agent";
import { upsertGuide } from "@/lib/guides";

export const maxDuration = 60;

const requestSchema = z.object({
  query: z.string().trim().min(1, "Query is required").max(200),
  forceRefresh: z.boolean().optional().default(false),
});

// Simple in-memory rate limit: 10 requests per minute per IP
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 10;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipHits.get(ip) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX) {
    ipHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
  return false;
}

function quickSlug(input: string): string {
  return input
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .split("/")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Rate limit exceeded (max 10 investigations per minute)." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request" },
      { status: 400 }
    );
  }

  const { query, forceRefresh } = parsed.data;
  const runId = crypto.randomUUID();
  const startedAt = Date.now();
  const createdAt = new Date().toISOString();

  // Check if guide already exists when !forceRefresh
  if (!forceRefresh) {
    const candidateSlug = quickSlug(query);
    const existing = await db
      .select({ slug: guides.slug, appName: guides.appName })
      .from(guides)
      .where(
        sql`lower(${guides.slug}) = ${candidateSlug} OR lower(${guides.appName}) = ${query.toLowerCase()}`
      )
      .limit(1);

    if (existing.length > 0) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(
            encoder.encode(
              formatSse("status", {
                step: "searching",
                message: `Found existing guide for ${existing[0].appName}.`,
              })
            )
          );
          controller.enqueue(
            encoder.encode(
              formatSse("complete", {
                slug: existing[0].slug,
                durationMs: Date.now() - startedAt,
                cached: true,
              })
            )
          );
          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }
  }

  await db.insert(investigationRuns).values({
    id: runId,
    query,
    guideSlug: null,
    status: "running",
    stepsLogJson: JSON.stringify([]),
    durationMs: null,
    createdAt,
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(formatSse(event, data)));
      };

      try {
        const { guide, logs } = await runInvestigationAgent(query, (progress) => {
          send("status", {
            step: progress.step,
            message: progress.message,
          });
        });

        const saved = await upsertGuide(guide);
        const durationMs = Date.now() - startedAt;

        await db
          .update(investigationRuns)
          .set({
            guideSlug: saved.slug,
            status: "completed",
            stepsLogJson: JSON.stringify(logs),
            durationMs,
          })
          .where(eq(investigationRuns.id, runId));

        send("complete", {
          slug: saved.slug,
          durationMs,
          cached: false,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Investigation failed";
        const durationMs = Date.now() - startedAt;

        await db
          .update(investigationRuns)
          .set({
            status: "failed",
            stepsLogJson: JSON.stringify([
              {
                step: "error",
                message,
                timestamp: new Date().toISOString(),
              },
            ]),
            durationMs,
          })
          .where(eq(investigationRuns.id, runId));

        send("error", { message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
