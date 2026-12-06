import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, type GuideRow } from "@/db";
import { guides } from "@/db/schema";
import {
  agentVsHumanSchema,
  difficultySchema,
  evidenceItemSchema,
  guidePayloadSchema,
  guideRecordSchema,
  guideSummarySchema,
  requirementsSchema,
  setupStepSchema,
  sourceTypeSchema,
  type GuidePayload,
  type GuideRecord,
  type GuideSummary,
} from "./schema";

export async function upsertGuide(payload: GuidePayload): Promise<GuideRecord> {
  const valid = guidePayloadSchema.parse(payload);
  const now = new Date().toISOString();

  const existing = await db
    .select({ id: guides.id })
    .from(guides)
    .where(eq(guides.slug, valid.slug))
    .limit(1);

  const id = existing[0]?.id ?? crypto.randomUUID();

  await db
    .insert(guides)
    .values({
      id,
      slug: valid.slug,
      appName: valid.appName,
      websiteUrl: valid.websiteUrl,
      developerPortalUrl: valid.developerPortalUrl,
      difficulty: valid.difficulty,
      setupTimeEstimate: valid.setupTimeEstimate,
      approvalWaitEstimate: valid.approvalWaitEstimate,
      approvalRequired: valid.approvalRequired ? 1 : 0,
      composioManagedNote: valid.composioManagedNote,
      summary: valid.summary,
      requirementsJson: JSON.stringify(valid.requirements),
      stepsJson: JSON.stringify(valid.steps),
      agentVsHumanJson: JSON.stringify(valid.agentVsHuman),
      evidenceJson: JSON.stringify(valid.evidence),
      sourceType: valid.sourceType,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: guides.slug,
      set: {
        appName: valid.appName,
        websiteUrl: valid.websiteUrl,
        developerPortalUrl: valid.developerPortalUrl,
        difficulty: valid.difficulty,
        setupTimeEstimate: valid.setupTimeEstimate,
        approvalWaitEstimate: valid.approvalWaitEstimate,
        approvalRequired: valid.approvalRequired ? 1 : 0,
        composioManagedNote: valid.composioManagedNote,
        summary: valid.summary,
        requirementsJson: JSON.stringify(valid.requirements),
        stepsJson: JSON.stringify(valid.steps),
        agentVsHumanJson: JSON.stringify(valid.agentVsHuman),
        evidenceJson: JSON.stringify(valid.evidence),
        sourceType: valid.sourceType,
        updatedAt: now,
      },
    });

  const [saved] = await db
    .select()
    .from(guides)
    .where(eq(guides.slug, valid.slug))
    .limit(1);

  return hydrateGuideRow(saved);
}

export function hydrateGuideRow(row: GuideRow): GuideRecord {
  return guideRecordSchema.parse({
    id: row.id,
    slug: row.slug,
    appName: row.appName,
    websiteUrl: row.websiteUrl,
    developerPortalUrl: row.developerPortalUrl,
    difficulty: difficultySchema.parse(row.difficulty),
    setupTimeEstimate: row.setupTimeEstimate,
    approvalWaitEstimate: row.approvalWaitEstimate,
    approvalRequired: Boolean(row.approvalRequired),
    composioManagedNote: row.composioManagedNote,
    summary: row.summary,
    requirements: requirementsSchema.parse(JSON.parse(row.requirementsJson)),
    steps: z.array(setupStepSchema).parse(JSON.parse(row.stepsJson)),
    agentVsHuman: agentVsHumanSchema.parse(JSON.parse(row.agentVsHumanJson)),
    evidence: z.array(evidenceItemSchema).parse(JSON.parse(row.evidenceJson)),
    sourceType: sourceTypeSchema.parse(row.sourceType),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
}

export function toGuideSummary(row: GuideRow): GuideSummary {
  return guideSummarySchema.parse({
    slug: row.slug,
    appName: row.appName,
    difficulty: row.difficulty,
    setupTimeEstimate: row.setupTimeEstimate,
    approvalWaitEstimate: row.approvalWaitEstimate,
    approvalRequired: Boolean(row.approvalRequired),
    sourceType: row.sourceType,
    summary: row.summary,
  });
}
