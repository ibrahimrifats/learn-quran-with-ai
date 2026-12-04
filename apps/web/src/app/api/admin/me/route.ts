import { NextResponse } from "next/server";

import { getIsAdmin } from "@/lib/admin/require-admin";

/** Tells the account menu whether to show the Dashboard link. Answers only true/false. */
export async function GET() {
  const isAdmin = await getIsAdmin();
  return NextResponse.json({ isAdmin }, { headers: { "Cache-Control": "private, no-store" } });
}
