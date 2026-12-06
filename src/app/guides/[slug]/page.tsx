import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { guides } from "@/db/schema";
import { hydrateGuideRow } from "@/lib/guides";
import {
  DifficultyBadge,
  EvidenceBadge,
  OwnerBadge,
  SourceBadge,
} from "@/components/badges";
import { GuideActions } from "@/components/guide-actions";

export const dynamic = "force-dynamic";

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const rows = await db
    .select()
    .from(guides)
    .where(eq(guides.slug, slug))
    .limit(1);

  if (rows.length === 0) {
    notFound();
  }

  const guide = hydrateGuideRow(rows[0]);

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <GuideActions guide={guide} />

      <main className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        {/* Guide Header */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {guide.appName}
            </h1>
            <DifficultyBadge difficulty={guide.difficulty} />
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                guide.approvalRequired
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {guide.approvalRequired
                ? "Approval Required"
                : "No Review Required"}
            </span>
            <SourceBadge sourceType={guide.sourceType} />
          </div>

          <p className="mt-3 text-base text-slate-700">{guide.summary}</p>

          {(guide.developerPortalUrl || guide.websiteUrl) && (
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
              {guide.developerPortalUrl && (
                <a
                  href={guide.developerPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono font-medium text-indigo-700 hover:underline"
                >
                  Developer Portal: {guide.developerPortalUrl} ↗
                </a>
              )}
              {guide.websiteUrl && (
                <a
                  href={guide.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-slate-500 hover:underline"
                >
                  {guide.websiteUrl} ↗
                </a>
              )}
            </div>
          )}

          {/* 3-Card Summary Strip */}
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Active Setup
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900">
                {guide.setupTimeEstimate}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Approval Wait
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-900">
                {guide.approvalWaitEstimate}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 sm:col-span-1">
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Composio Managed Auth
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {guide.composioManagedNote}
              </p>
            </div>
          </div>
        </header>

        {/* 1. Agent vs. Human Split */}
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            1. Agent vs. Human Split
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-indigo-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-indigo-900">
                What an Agent Can Do
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {guide.agentVsHuman.agentCanDo.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 text-indigo-600">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Where You Must Take Over
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {guide.agentVsHuman.humanMustDo.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 text-slate-500">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 2. Step-by-Step Setup & Next Actions */}
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            2. Step-by-Step Setup &amp; Next Actions
          </h2>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {guide.steps.map((step) => (
              <div
                key={step.order}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 font-mono text-xs font-semibold text-white">
                    {step.order}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {step.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{step.detail}</p>
                  </div>
                </div>
                <div className="shrink-0 pl-9 sm:pl-0">
                  <OwnerBadge owner={step.owner} />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Requirements, Nuances & Blocker Playbook */}
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            3. Requirements, Nuances &amp; Blocker Playbook
          </h2>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-slate-900">Account / Tier</dt>
                <dd className="mt-1 text-slate-600">
                  {guide.requirements.accountTier}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900">
                  Redirect URI Rules
                </dt>
                <dd className="mt-1 text-slate-600">
                  {guide.requirements.redirectUriRules}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900">Scope Notes</dt>
                <dd className="mt-1 text-slate-600">
                  {guide.requirements.scopeNotes}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900">Token Quirks</dt>
                <dd className="mt-1 text-slate-600">
                  {guide.requirements.tokenQuirks}
                </dd>
              </div>
            </dl>

            {guide.requirements.blockers.length > 0 && (
              <div className="mt-6 border-t border-slate-200 pt-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Common Blockers &amp; How to Proceed
                </h3>
                <div className="mt-3 space-y-3">
                  {guide.requirements.blockers.map((blocker, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm"
                    >
                      <div className="font-semibold text-slate-900">
                        {blocker.title}
                      </div>
                      <p className="mt-1 text-slate-600">
                        {blocker.description}
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-slate-800">
                        Remediation: {blocker.remediation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. Evidence & What Was Checked */}
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            4. Evidence &amp; What Was Checked
          </h2>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {guide.evidence.map((ev, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="shrink-0 pt-0.5">
                    <EvidenceBadge status={ev.status} />
                  </div>
                  <div className="text-sm">
                    <p className="text-slate-800">{ev.claim}</p>
                    {ev.sourceUrl && (
                      <a
                        href={ev.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block break-all font-mono text-xs text-indigo-700 hover:underline"
                      >
                        {ev.sourceUrl} ↗
                      </a>
                    )}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400">
                  {ev.checkedAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
