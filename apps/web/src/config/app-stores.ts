/**
 * Where the native apps are published. Both are optional: a store button
 * appears on the invite page only once its listing exists.
 *
 * - NEXT_PUBLIC_APP_STORE_URL: the full App Store link, e.g. https://apps.apple.com/app/id1234567890
 * - NEXT_PUBLIC_PLAY_STORE_PACKAGE: the Android application id (com.noor.quran)
 */
export const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL ?? "";
export const PLAY_STORE_PACKAGE = process.env.NEXT_PUBLIC_PLAY_STORE_PACKAGE ?? "";
