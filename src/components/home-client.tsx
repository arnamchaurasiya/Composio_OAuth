"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Difficulty, GuideSummary } from "@/lib/schema";
import { DifficultyBadge, SourceBadge } from "./badges";

interface ProgressItem {
  step: string;
  message: string;
  done: boolean;
}

export function HomeClient({
  initialGuides,
}: {
  initialGuides: GuideSummary[];
}) {
  const router = useRouter();
  const [guides] = useState<GuideSummary[]>(initialGuides);

  // Filters
  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState<"all" | Difficulty>(
    "all"
  );
  const [approvalFilter, setApprovalFilter] = useState<
    "all" | "instant" | "review"
  >("all");

  // Live investigation state
  const [query, setQuery] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<ProgressItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedSlug, setCompletedSlug] = useState<string | null>(null);

  const filteredGuides = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guides.filter((g) => {
      if (
        q &&
        !g.appName.toLowerCase().includes(q) &&
        !g.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (difficultyFilter !== "all" && g.difficulty !== difficultyFilter) {
        return false;
      }
      if (approvalFilter === "instant" && g.approvalRequired) return false;
      if (approvalFilter === "review" && !g.approvalRequired) return false;
      return true;
    });
  }, [guides, search, difficultyFilter, approvalFilter]);

  async function handleInvestigate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isRunning) return;

    setIsRunning(true);
    setProgress([]);
    setErrorMsg(null);
    setCompletedSlug(null);

    try {
      const res = await fetch("/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error || `Request failed (${res.status})`);
      }

      if (!res.body) {
        throw new Error("No response stream received.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const lines = frame.split("\n");
          let eventType = "message";
          let dataLine = "";

          for (const line of lines) {
            if (line.startsWith("event:")) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLine = line.slice(5).trim();
            }
          }

          if (!dataLine) continue;
          const payload = JSON.parse(dataLine) as {
            step?: string;
            message?: string;
            slug?: string;
          };

          if (eventType === "status" && payload.message) {
            setProgress((prev) => [
              ...prev.map((item) => ({ ...item, done: true })),
              {
                step: payload.step || "working",
                message: payload.message!,
                done: false,
              },
            ]);
          } else if (eventType === "complete" && payload.slug) {
            setProgress((prev) => prev.map((item) => ({ ...item, done: true })));
            setCompletedSlug(payload.slug);
            setIsRunning(false);
            router.push(`/guides/${payload.slug}`);
            return;
          } else if (eventType === "error") {
            throw new Error(payload.message || "Investigation failed.");
          }
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to investigate app."
      );
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {/* Header */}
      <header className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              OAuth Readiness Hub
            </h1>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600">
              100-App Library
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Know setup effort, approval wait &amp; blockers before you integrate.
          </p>
        </div>
      </header>

      {/* Live Investigation Submit Bar */}
      <section className="mb-8 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <form
          onSubmit={handleInvestigate}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isRunning}
            placeholder='Enter app name or URL (e.g. "Figma", "https://cal.com")'
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none disabled:bg-slate-50"
          />
          <button
            type="submit"
            disabled={isRunning || !query.trim()}
            className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? "Investigating..." : "Investigate"}
          </button>
        </form>

        {/* Inline Live SSE Progress Box */}
        {(progress.length > 0 || errorMsg || completedSlug) && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm">
            <ul className="space-y-1.5 font-mono text-xs text-slate-700">
              {progress.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className={
                      item.done
                        ? "text-emerald-600"
                        : "animate-pulse text-indigo-600"
                    }
                  >
                    {item.done ? "✓" : "●"}
                  </span>
                  <span>{item.message}</span>
                </li>
              ))}
            </ul>
            {errorMsg && (
              <p className="mt-2 text-xs font-medium text-rose-600">
                Error: {errorMsg}
              </p>
            )}
            {completedSlug && (
              <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2.5">
                <span className="text-xs font-medium text-emerald-700">
                  Guide ready! Redirecting...
                </span>
                <Link
                  href={`/guides/${completedSlug}`}
                  className="text-xs font-semibold text-slate-900 underline underline-offset-2"
                >
                  Open Guide -&gt;
                </Link>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Filter Bar */}
      <section className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search library..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none sm:max-w-xs"
        />

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <span className="px-1.5 font-medium text-slate-500">
              Difficulty:
            </span>
            {(["all", "easy", "medium", "hard"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`rounded-md px-2 py-1 font-medium capitalize transition ${
                  difficultyFilter === level
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {level === "medium" ? "Med" : level}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
            <span className="px-1.5 font-medium text-slate-500">
              Approval:
            </span>
            {(
              [
                ["all", "All"],
                ["instant", "Instant"],
                ["review", "Review Req."],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setApprovalFilter(val)}
                className={`rounded-md px-2 py-1 font-medium transition ${
                  approvalFilter === val
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Guides Grid */}
      {filteredGuides.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No matching guides in the library. Try submitting the app above for a
          live agent investigation.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredGuides.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-slate-900 group-hover:underline">
                    {guide.appName}
                  </h2>
                  <DifficultyBadge difficulty={guide.difficulty} />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-slate-600">
                  <span>Setup: {guide.setupTimeEstimate}</span>
                  <span className="text-slate-300">|</span>
                  <span>Wait: {guide.approvalWaitEstimate}</span>
                </div>

                <p className="mt-2.5 line-clamp-2 text-sm text-slate-600">
                  {guide.summary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <SourceBadge sourceType={guide.sourceType} />
                <span className="text-xs font-semibold text-slate-900">
                  View -&gt;
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
