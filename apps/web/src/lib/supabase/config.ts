/**
 * Supabase settings, read once. The publishable key is designed to be public:
 * Row Level Security (supabase/migrations) decides what it may read or write.
 *
 * Empty values are allowed, so contributors can run the site without a
 * Supabase project: data then comes from the local files in public/quran,
 * and the login button explains that sign-in is not set up.
 */
export const supabaseConfig = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
};

export const isSupabaseConfigured = Boolean(supabaseConfig.url && supabaseConfig.publishableKey);
