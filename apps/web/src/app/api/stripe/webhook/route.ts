import { NextResponse } from "next/server";

/**
 * Placeholder: donations through Stripe are planned but not built yet.
 * 501 tells any caller clearly that this endpoint does not work yet.
 */
export function POST() {
  return NextResponse.json({ error: "Not implemented yet" }, { status: 501 });
}
