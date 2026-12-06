import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const guides = sqliteTable("guides", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  appName: text("app_name").notNull(),
  websiteUrl: text("website_url"),
  developerPortalUrl: text("developer_portal_url"),
  difficulty: text("difficulty").notNull(),
  setupTimeEstimate: text("setup_time_estimate").notNull(),
  approvalWaitEstimate: text("approval_wait_estimate").notNull(),
  approvalRequired: integer("approval_required").notNull().default(0),
  composioManagedNote: text("composio_managed_note").notNull(),
  summary: text("summary").notNull(),
  requirementsJson: text("requirements_json").notNull(),
  stepsJson: text("steps_json").notNull(),
  agentVsHumanJson: text("agent_vs_human_json").notNull(),
  evidenceJson: text("evidence_json").notNull(),
  sourceType: text("source_type").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const investigationRuns = sqliteTable("investigation_runs", {
  id: text("id").primaryKey(),
  query: text("query").notNull(),
  guideSlug: text("guide_slug"),
  status: text("status").notNull(),
  stepsLogJson: text("steps_log_json").notNull(),
  durationMs: integer("duration_ms"),
  createdAt: text("created_at").notNull(),
});
