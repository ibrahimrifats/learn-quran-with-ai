import { BookOpen, Copy, Link2, type LucideIcon } from "lucide-react";

import type { UiText } from "@/i18n/ui-text/build-ui-text";
import { stripFootnoteMarkers } from "@/lib/quran-data/translation-format";
import type { Ayah } from "@/types/quran";

/** Everything an action may need about the ayah it runs on. */
export interface AyahActionContext {
  ayah: Ayah;
  /** "2:255" */
  reference: string;
  surahName: string;
  /** "Source: QuranEnc.com · …", so a copied translation keeps its source. */
  credit: string;
  /** Absolute link to this ayah's page, in the visitor's language. */
  url: string;
  openTafseer: () => void;
}

export type AyahActionResult = "copied" | "failed" | "done";

/**
 * One item of the ayah "⋯" menu. The menu renders whatever is in
 * AYAH_ACTIONS, so a new action (Play, Bookmark, Planner…) is one new object
 * here, not a change to the menu component (Open/Closed principle).
 */
export interface AyahAction {
  id: string;
  icon: LucideIcon;
  label: (text: UiText) => string;
  run: (context: AyahActionContext) => Promise<AyahActionResult>;
}

/** Arabic, translation, reference and link: the format people paste into chats. */
export function formatAyahForCopy({ ayah, reference, surahName, credit, url }: AyahActionContext) {
  return [ayah.textArabic, stripFootnoteMarkers(ayah.translation), `— ${surahName} ${reference}`, ayah.translation && credit, url].filter(Boolean).join("\n\n");
}

async function copy(text: string): Promise<AyahActionResult> {
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    // Clipboard is blocked on insecure origins or by some browsers' settings.
    return "failed";
  }
}

export const AYAH_ACTIONS: AyahAction[] = [
  {
    id: "copy-text",
    icon: Copy,
    label: (text) => text.ayahMenu.copyText,
    run: (context) => copy(formatAyahForCopy(context)),
  },
  {
    id: "copy-link",
    icon: Link2,
    label: (text) => text.ayahMenu.copyLink,
    run: (context) => copy(context.url),
  },
  {
    id: "tafseer",
    icon: BookOpen,
    label: (text) => text.ayahMenu.tafseer,
    run: async (context) => {
      context.openTafseer();
      return "done";
    },
  },
  // Planned, added here when their features exist:
  //   play-ayah (recitation audio), bookmark (BookmarkStore), planner.
];

/** Share targets used when the browser has no native share sheet (most desktops). */
export const SHARE_TARGETS = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    href: (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`,
  },
  {
    id: "telegram",
    name: "Telegram",
    href: (text: string, url: string) =>
      `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  },
  {
    id: "x",
    name: "X",
    href: (text: string, url: string) =>
      `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
  },
  {
    id: "facebook",
    name: "Facebook",
    href: (_text: string, url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
  },
] as const;
