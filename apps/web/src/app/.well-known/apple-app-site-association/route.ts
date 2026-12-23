import { appleAppSiteAssociation } from "@/lib/mobile/app-links";

/** Read by Apple's servers when the app is installed. Must be JSON, without a redirect. */
export function GET() {
  const body = appleAppSiteAssociation(process.env.APPLE_TEAM_ID);
  if (!body) return new Response(null, { status: 404 });
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
