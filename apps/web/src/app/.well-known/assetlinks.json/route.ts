import { androidAssetLinks } from "@/lib/mobile/app-links";

/** Read by Android when the app is installed. Must be JSON, without a redirect. */
export function GET() {
  const body = androidAssetLinks(process.env.ANDROID_CERT_SHA256);
  if (!body) return new Response(null, { status: 404 });
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
