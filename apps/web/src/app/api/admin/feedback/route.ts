import { NextResponse, type NextRequest } from "next/server";

import { services } from "@/data/services";
import { getIsAdmin } from "@/lib/admin/require-admin";

const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

/**
 * Operator-only keyset pagination for feedback (25 at a time by default).
 * Fails closed with 403 for anyone who is not a verified admin.
 */
export async function GET(request: NextRequest) {
  if (!(await getIsAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  }

  const reader = services.admin;
  if (!reader) {
    return NextResponse.json(
      { error: "Admin reader unavailable" },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const { searchParams } = new URL(request.url);
  const cursor = searchParams.get("cursor");
  const rawLimit = Number(searchParams.get("limit") ?? DEFAULT_PAGE_SIZE);
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(1, Math.trunc(rawLimit)), MAX_PAGE_SIZE) : DEFAULT_PAGE_SIZE;

  try {
    const page = await reader.feedback(cursor, limit);
    return NextResponse.json(page, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load feedback" },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
