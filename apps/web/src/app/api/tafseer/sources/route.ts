import { connection } from "next/server";

import { services } from "@/data/services";

/**
 * Every tafseer a reader can choose, read from the database: a new one is
 * listed within the hour, with no deploy and no app update. The short cache
 * is for that; the same answer goes to everyone.
 */
export async function GET() {
  // At request time only: a database that is away during a build must not be baked in as the answer.
  await connection();
  try {
    return Response.json(await services.tafseer.sources(), {
      headers: { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=3600" },
    });
  } catch {
    return Response.json({ error: "Unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
