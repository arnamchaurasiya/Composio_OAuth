import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { guides } from "@/db/schema";
import { hydrateGuideRow } from "@/lib/guides";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const rows = await db
      .select()
      .from(guides)
      .where(eq(guides.slug, slug))
      .limit(1);

    if (rows.length === 0) {
      return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    }

    return NextResponse.json(hydrateGuideRow(rows[0]));
  } catch (error) {
    console.error("GET /api/guides/[slug] error:", error);
    return NextResponse.json(
      { error: "Failed to fetch guide" },
      { status: 500 }
    );
  }
}
