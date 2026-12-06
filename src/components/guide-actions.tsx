"use client";

import { useState } from "react";
import Link from "next/link";
import type { GuideRecord } from "@/lib/schema";
import { guideToMarkdown } from "@/lib/to-markdown";

export function GuideActions({ guide }: { guide: GuideRecord }) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  async function handleCopyMd() {
    try {
      await navigator.clipboard.writeText(guideToMarkdown(guide));
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Clipboard blocked
    }
  }

  return (
    <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            &lt;- Back to Library
          </Link>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <span className="hidden font-mono text-xs text-slate-500 sm:inline">
            /guides/{guide.slug}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {copiedLink ? "Copied Link!" : "Copy Link"}
          </button>
          <button
            type="button"
            onClick={handleCopyMd}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
          >
            {copiedMd ? "Copied MD!" : "Copy MD"}
          </button>
        </div>
      </div>
    </div>
  );
}
