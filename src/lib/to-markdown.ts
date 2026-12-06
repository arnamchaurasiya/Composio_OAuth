import type { GuideRecord } from "./schema";

export function guideToMarkdown(guide: GuideRecord): string {
  const lines: string[] = [];

  lines.push(`# ${guide.appName} — OAuth Readiness & Setup Guide`);
  lines.push("");
  lines.push(
    `**Difficulty:** ${guide.difficulty.toUpperCase()} | **Active Setup:** ${guide.setupTimeEstimate} | **Approval Wait:** ${guide.approvalWaitEstimate} | **Source:** ${guide.sourceType === "curated" ? "Curated" : "Agent Generated"}`
  );
  if (guide.developerPortalUrl) {
    lines.push(`**Developer Portal:** ${guide.developerPortalUrl}`);
  }
  if (guide.websiteUrl) {
    lines.push(`**Website:** ${guide.websiteUrl}`);
  }
  lines.push("");
  lines.push(`> ${guide.summary}`);
  lines.push("");
  lines.push("## Composio Managed Auth vs. Custom OAuth");
  lines.push(guide.composioManagedNote);
  lines.push("");
  lines.push("## 1. Agent vs. Human Split");
  lines.push("### What an Agent Can Do");
  for (const item of guide.agentVsHuman.agentCanDo) {
    lines.push(`- ${item}`);
  }
  lines.push("");
  lines.push("### Where You Must Take Over");
  for (const item of guide.agentVsHuman.humanMustDo) {
    lines.push(`- ${item}`);
  }
  lines.push("");
  lines.push("## 2. Step-by-Step Setup & Next Actions");
  for (const step of guide.steps) {
    const ownerTag = step.owner === "agent" ? "[Agent]" : "[Human]";
    lines.push(`${step.order}. **${step.title}** ${ownerTag} — ${step.detail}`);
  }
  lines.push("");
  lines.push("## 3. Requirements, Nuances & Blocker Playbook");
  lines.push(`- **Account / Tier:** ${guide.requirements.accountTier}`);
  lines.push(`- **Redirect URI Rules:** ${guide.requirements.redirectUriRules}`);
  lines.push(`- **Scope Notes:** ${guide.requirements.scopeNotes}`);
  lines.push(`- **Token Quirks:** ${guide.requirements.tokenQuirks}`);
  if (guide.requirements.blockers.length > 0) {
    lines.push("");
    lines.push("### Common Blockers");
    for (const blocker of guide.requirements.blockers) {
      lines.push(`- **${blocker.title}:** ${blocker.description}`);
      lines.push(`  - *Remediation:* ${blocker.remediation}`);
    }
  }
  lines.push("");
  lines.push("## 4. Evidence & What Was Checked");
  for (const ev of guide.evidence) {
    const statusTag = `[${ev.status.toUpperCase()}]`;
    const sourcePart = ev.sourceUrl ? ` (${ev.sourceUrl})` : "";
    lines.push(`- ${statusTag} ${ev.claim}${sourcePart}`);
  }

  return lines.join("\n");
}
