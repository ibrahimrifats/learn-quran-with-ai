/**
 * Where the native apps are published. Both are optional: store buttons, the
 * iPhone banner and the search data appear only once a listing exists.
 *
 * - NEXT_PUBLIC_APP_STORE_URL: the full App Store link, e.g. https://apps.apple.com/app/id1234567890
 * - NEXT_PUBLIC_PLAY_STORE_PACKAGE: the Android application id (com.learnquranwithai.noor)
 */
export const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL ?? "";
export const PLAY_STORE_PACKAGE = process.env.NEXT_PUBLIC_PLAY_STORE_PACKAGE ?? "";

/** "1234567890" from the App Store link: Safari's own "open in the app" banner needs it. */
export function appStoreId(url: string): string | null {
  return /\/id(\d+)/.exec(url)?.[1] ?? null;
}

export function playStoreUrl(packageName: string): string | null {
  return packageName ? `https://play.google.com/store/apps/details?id=${packageName}` : null;
}
