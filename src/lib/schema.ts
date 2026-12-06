import { z } from "zod";

export const difficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof difficultySchema>;

export const evidenceStatusSchema = z.enum([
  "verified",
  "estimated",
  "unverified",
]);
export type EvidenceStatus = z.infer<typeof evidenceStatusSchema>;

export const stepOwnerSchema = z.enum(["agent", "human"]);
export type StepOwner = z.infer<typeof stepOwnerSchema>;

export const sourceTypeSchema = z.enum(["curated", "agent_generated"]);
export type SourceType = z.infer<typeof sourceTypeSchema>;

export const blockerSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  remediation: z.string().min(1),
});
export type Blocker = z.infer<typeof blockerSchema>;

export const requirementsSchema = z.object({
  accountTier: z.string().min(1),
  redirectUriRules: z.string().min(1),
  scopeNotes: z.string().min(1),
  tokenQuirks: z.string().min(1),
  blockers: z.array(blockerSchema),
});
export type Requirements = z.infer<typeof requirementsSchema>;

export const setupStepSchema = z.object({
  order: z.number().int().positive(),
  title: z.string().min(1),
  detail: z.string().min(1),
  owner: stepOwnerSchema,
});
export type SetupStep = z.infer<typeof setupStepSchema>;

export const agentVsHumanSchema = z.object({
  agentCanDo: z.array(z.string().min(1)),
  humanMustDo: z.array(z.string().min(1)),
});
export type AgentVsHuman = z.infer<typeof agentVsHumanSchema>;

export const evidenceItemSchema = z.object({
  claim: z.string().min(1),
  sourceUrl: z.string().nullable(),
  status: evidenceStatusSchema,
  checkedAt: z.string().min(1),
});
export type EvidenceItem = z.infer<typeof evidenceItemSchema>;

export const guidePayloadSchema = z.object({
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  appName: z.string().min(1),
  websiteUrl: z.string().url().nullable(),
  developerPortalUrl: z.string().url().nullable(),
  difficulty: difficultySchema,
  setupTimeEstimate: z.string().min(1),
  approvalWaitEstimate: z.string().min(1),
  approvalRequired: z.boolean(),
  composioManagedNote: z.string().min(1),
  summary: z.string().min(1),
  requirements: requirementsSchema,
  steps: z.array(setupStepSchema).min(1),
  agentVsHuman: agentVsHumanSchema,
  evidence: z.array(evidenceItemSchema).min(1),
  sourceType: sourceTypeSchema,
});
export type GuidePayload = z.infer<typeof guidePayloadSchema>;

export const guideRecordSchema = guidePayloadSchema.extend({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
export type GuideRecord = z.infer<typeof guideRecordSchema>;

export const guideSummarySchema = z.object({
  slug: z.string(),
  appName: z.string(),
  difficulty: difficultySchema,
  setupTimeEstimate: z.string(),
  approvalWaitEstimate: z.string(),
  approvalRequired: z.boolean(),
  sourceType: sourceTypeSchema,
  summary: z.string(),
});
export type GuideSummary = z.infer<typeof guideSummarySchema>;

export const investigationStepLogSchema = z.object({
  step: z.string(),
  message: z.string(),
  timestamp: z.string(),
  tool: z.string().optional(),
  url: z.string().optional(),
});
export type InvestigationStepLog = z.infer<typeof investigationStepLogSchema>;
