/**
 * Public address of the generated Quran JSON (translations, surah names,
 * manifest). The server and the browser read the same files:
 *
 *   empty → "/quran" on this site (public/quran, fine for one server)
 *   set   → a CDN such as Supabase Storage or R2, which serves static files
 *           from locations near each reader and takes that load off the app.
 */
export const QURAN_DATA_PUBLIC_URL = (process.env.NEXT_PUBLIC_QURAN_DATA_BASE_URL || "/quran").replace(/\/+$/, "");
