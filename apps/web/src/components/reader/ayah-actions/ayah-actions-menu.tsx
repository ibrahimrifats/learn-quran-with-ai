"use client";

import { Bookmark, Check, ChevronDown, EllipsisVertical, Mail, Share2, TriangleAlert } from "lucide-react";
import { useState } from "react";

import { useOpenInMushaf } from "@/components/mushaf/use-open-in-mushaf";
import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { toggleSavedAyah, useIsAyahSaved } from "@/hooks/use-on-device-reading";
import { useUiText } from "@/i18n/ui-text/client";
import { withLocale } from "@/lib/locale-path";
import { cn } from "@/lib/utils";
import type { Ayah } from "@/types/quran";

import { AYAH_ACTIONS, SHARE_TARGETS, type AyahActionContext, type AyahActionResult } from "./ayah-actions";

const FEEDBACK_MS = 1200;

interface ShareLink {
  id: string;
  name: string;
  href: string;
}

interface AyahActionsMenuProps {
  ayah: Ayah;
  surahNumber: number;
  reference: string;
  surahName: string;
  surahSlug: string;
  onOpenTafseer: () => void;
}

const itemClass =
  "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start text-[15px] text-text no-underline hover:bg-surface-2";

/** The ayah "⋯" menu: renders every action in AYAH_ACTIONS, plus Share. */
export function AyahActionsMenu({ ayah, surahNumber, reference, surahName, surahSlug, onOpenTafseer }: AyahActionsMenuProps) {
  const text = useUiText();
  const locale = useCurrentLocale();
  const isSaved = useIsAyahSaved(surahNumber, ayah.number);
  const openInMushaf = useOpenInMushaf();
  const [isOpen, setIsOpen] = useState(false);
  // Share links are built once, at click time (they need window.location).
  const [shareLinks, setShareLinks] = useState<ShareLink[] | null>(null);
  const [feedback, setFeedback] = useState<{
    id: string;
    result: AyahActionResult;
  } | null>(null);

  // Built at click time: window.location is only read in the browser.
  const buildContext = (): AyahActionContext => ({
    ayah,
    reference,
    surahName,
    url: new URL(withLocale(locale, routes.ayah(surahSlug, ayah.number)), window.location.origin).toString(),
    openTafseer: onOpenTafseer,
    openMushaf: () => void openInMushaf(surahNumber, ayah.number),
  });

  const close = () => {
    setIsOpen(false);
    setShareLinks(null);
    setFeedback(null);
  };

  const handleAction = async (actionId: string) => {
    const action = AYAH_ACTIONS.find((item) => item.id === actionId);
    if (!action) return;

    const result = await action.run(buildContext());
    if (result === "done") return close();

    // Show "Copied" (or the failure) briefly, then close.
    setFeedback({ id: actionId, result });
    window.setTimeout(close, FEEDBACK_MS);
  };

  const handleShare = async () => {
    const context = buildContext();
    const shareText = `${surahName} ${reference}`;

    // Phones (and some desktops) have a native share sheet: use it.
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: shareText,
          text: `${ayah.translation}\n\n— ${shareText}`,
          url: context.url,
        });
      } catch {
        // The user closed the share sheet: nothing to do.
      }
      return close();
    }
    if (shareLinks) return setShareLinks(null);

    const message = `${ayah.translation} — ${shareText}`;
    setShareLinks([
      ...SHARE_TARGETS.map((target) => ({
        id: target.id,
        name: target.name,
        href: target.href(message, context.url),
      })),
      {
        id: "email",
        name: text.ayahMenu.email,
        href: `mailto:?subject=${encodeURIComponent(shareText)}&body=${encodeURIComponent(`${message}\n\n${context.url}`)}`,
      },
    ]);
  };

  return (
    <Popover open={isOpen} onOpenChange={(open) => (open ? setIsOpen(true) : close())}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={text.reader.ayahOptions(reference)}
          className={cn(layoutClasses.reader.ayahAction, "px-2")}
        >
          <EllipsisVertical aria-hidden="true" className="size-4" />
        </button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[min(260px,calc(100vw-32px))] p-2">
        <ul role="menu" aria-label={text.reader.ayahOptions(reference)}>
          <li role="none">
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={isSaved}
              onClick={() => toggleSavedAyah(surahNumber, ayah.number)}
              className={itemClass}
            >
              <Bookmark aria-hidden="true" className={cn("size-4", isSaved && "fill-current text-accent")} />
              {isSaved ? text.ayahMenu.removeBookmark : text.ayahMenu.bookmark}
            </button>
          </li>

          {AYAH_ACTIONS.map((action) => {
            const state = feedback?.id === action.id ? feedback.result : null;
            const Icon = state === "copied" ? Check : state === "failed" ? TriangleAlert : action.icon;

            return (
              <li key={action.id} role="none">
                <button type="button" role="menuitem" onClick={() => handleAction(action.id)} className={itemClass}>
                  <Icon
                    aria-hidden="true"
                    className={cn("size-4", state === "copied" && "text-ok", state === "failed" && "text-bad")}
                  />
                  {/* Announced by screen readers when it changes to "Copied". */}
                  <span aria-live="polite">
                    {state === "copied"
                      ? text.ayahMenu.copied
                      : state === "failed"
                        ? text.ayahMenu.copyFailed
                        : action.label(text)}
                  </span>
                </button>
              </li>
            );
          })}

          <li role="none">
            <button
              type="button"
              role="menuitem"
              aria-expanded={shareLinks !== null}
              onClick={handleShare}
              className={itemClass}
            >
              <Share2 aria-hidden="true" className="size-4" />
              <span className="flex-1">{text.ayahMenu.share}</span>
              <ChevronDown
                aria-hidden="true"
                className={cn("size-4 transition-transform", shareLinks && "rotate-180")}
              />
            </button>
          </li>

          {shareLinks?.map((link) => (
            <li key={link.id} role="none">
              <a
                role="menuitem"
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={close}
                className={cn(itemClass, "ps-10 text-sm")}
              >
                {link.id === "email" && <Mail aria-hidden="true" className="size-4" />}
                {link.name}
              </a>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
