import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, like, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { guides } from "@/db/schema";
import { toGuideSummary } from "@/lib/guides";
import { difficultySchema } from "@/lib/schema";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const difficultyParam = searchParams.get("difficulty")?.trim();
    const approvalParam = searchParams.get("approval")?.trim();

    const conditions: SQL[] = [];

    if (q) {
      const pattern = `%${q}%`;
      const searchCondition = or(
        like(guides.appName, pattern),
        like(guides.summary, pattern)
      );
      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    if (difficultyParam && difficultyParam !== "all") {
      const parsed = difficultySchema.safeParse(difficultyParam);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid difficulty filter. Use easy, medium, or hard." },
          { status: 400 }
        );
      }
      conditions.push(eq(guides.difficulty, parsed.data));
    }

    if (approvalParam && approvalParam !== "all") {
      if (approvalParam === "instant") {
        conditions.push(eq(guides.approvalRequired, 0));
      } else if (approvalParam === "review") {
        conditions.push(eq(guides.approvalRequired, 1));
      } else {
        return NextResponse.json(
          { error: "Invalid approval filter. Use instant or review." },
          { status: 400 }
        );
      }
    }

    const rows = await db
      .select()
      .from(guides)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(guides.updatedAt));

    return NextResponse.json({
      guides: rows.map(toGuideSummary),
    });
  } catch (error) {
    console.error("GET /api/guides error:", error);
    return NextResponse.json(
      { error: "Failed to fetch guides" },
      { status: 500 }
    );
  }
}
