/**
 * One id per deploy, set by next.config.ts (deploy timestamp + git commit).
 * It names the service worker and its page cache, so every deploy reaches
 * installed apps on its own: nobody has to remember to bump a version.
 * NEXT_PUBLIC_APP_VERSION (package.json "version") is the human release number sent to Quran Lab.
 */
export const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";
