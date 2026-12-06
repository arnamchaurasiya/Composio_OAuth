import type { Difficulty, EvidenceStatus, SourceType, StepOwner } from "@/lib/schema";

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  easy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  hard: "bg-rose-50 text-rose-700 border-rose-200",
};

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const EVIDENCE_STYLES: Record<EvidenceStatus, string> = {
  verified: "bg-emerald-50 text-emerald-700 border-emerald-200",
  estimated: "bg-amber-50 text-amber-700 border-amber-200",
  unverified: "bg-rose-50 text-rose-700 border-rose-200",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${DIFFICULTY_STYLES[difficulty]}`}
    >
      {DIFFICULTY_LABELS[difficulty]}
    </span>
  );
}

export function EvidenceBadge({ status }: { status: EvidenceStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${EVIDENCE_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function OwnerBadge({ owner }: { owner: StepOwner }) {
  const cls =
    owner === "agent"
      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
      : "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${cls}`}
    >
      {owner}
    </span>
  );
}

export function SourceBadge({ sourceType }: { sourceType: SourceType }) {
  return (
    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
      {sourceType === "curated" ? "Curated" : "Agent Generated"}
    </span>
  );
}
