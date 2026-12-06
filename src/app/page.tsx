import { desc } from "drizzle-orm";
import { db } from "@/db";
import { guides } from "@/db/schema";
import { toGuideSummary } from "@/lib/guides";
import { HomeClient } from "@/components/home-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rows = await db
    .select()
    .from(guides)
    .orderBy(desc(guides.updatedAt));

  const initialGuides = rows.map(toGuideSummary);

  return <HomeClient initialGuides={initialGuides} />;
}
