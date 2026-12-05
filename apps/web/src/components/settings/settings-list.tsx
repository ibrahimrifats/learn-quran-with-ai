"use client";

import { ChevronRight, Download, Globe, MessageSquare, Moon, Type } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { AuthButton } from "@/components/auth/auth-button";
import { InstallAppPopover } from "@/components/layout/install-app-popover";
import { useLanguage } from "@/components/providers/language-provider";
import { useIsDarkTheme } from "@/components/theme-toggle";
import { ListButtonRow, ListGroup, ListItemRow, ListLinkRow, listRowClass } from "@/components/ui/list-group";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import { OPEN_FEEDBACK_EVENT } from "@/lib/feedback/engagement";
import { applyTheme, type Theme } from "@/lib/theme";

import { OfflineSettingsSkeleton } from "./offline/offline-settings-skeleton";

const iconClass = "size-5";

// Browser-only (Cache Storage, the AI SDK) and below the fold: its code loads
// after the page, with a same-size skeleton until then so nothing jumps.
const OfflineSettings = dynamic(() => import("./offline/offline-settings").then((module) => module.OfflineSettings), {
  ssr: false,
  loading: () => <OfflineSettingsSkeleton />,
});

// Opened from "Reading text" only: its code loads on the first open, not with the page.
const SettingsSheet = dynamic(() => import("@/components/reader/settings/settings-sheet").then((module) => module.SettingsSheet), {
  ssr: false,
});

/**
 * The Settings tab's interactive groups. Every control reuses the one the
 * reader already has (the same theme store, text-settings sheet, install
 * dialog and feedback card), so a change here shows up everywhere at once.
 */
export function SettingsList() {
  const text = useUiText();
  const t = text.settingsPage;
  const { currentLanguage } = useLanguage();
  const isDark = useIsDarkTheme();
  const [isTextSheetOpen, setIsTextSheetOpen] = useState(false);
  const [hasOpenedTextSheet, setHasOpenedTextSheet] = useState(false);

  const themeOptions: { value: Theme; label: string }[] = [
    { value: "light", label: t.light },
    { value: "dark", label: t.dark },
  ];

  return (
    <>
      <ListGroup title={t.general}>
        <ListLinkRow
          href={routes.languages}
          icon={<Globe aria-hidden="true" className={iconClass} />}
          label={t.language}
          detail={currentLanguage.nameNative}
        />
        <ListItemRow>
          <span className="grid size-7 shrink-0 place-items-center text-accent">
            <Moon aria-hidden="true" className={iconClass} />
          </span>
          <span className="min-w-0 flex-1 text-[16px]">{t.appearance}</span>
          <SegmentedControl
            label={t.appearance}
            options={themeOptions}
            value={isDark ? "dark" : "light"}
            onChange={applyTheme}
          />
        </ListItemRow>
        <ListButtonRow
          icon={<Type aria-hidden="true" className={iconClass} />}
          label={t.readingText}
          detail={<span className="max-tablet:hidden">{t.readingTextBody}</span>}
          chevron
          aria-haspopup="dialog"
          onClick={() => {
            setHasOpenedTextSheet(true);
            setIsTextSheetOpen(true);
          }}
        />
      </ListGroup>

      <OfflineSettings />

      <ListGroup title={t.account}>
        <ListItemRow>
          <span className="min-w-0 flex-1 text-[16px]">{t.account}</span>
          <AuthButton />
        </ListItemRow>
      </ListGroup>

      <ListGroup title={t.app}>
        <ListButtonRow
          icon={<MessageSquare aria-hidden="true" className={iconClass} />}
          label={text.feedback.open}
          chevron
          onClick={() => window.dispatchEvent(new Event(OPEN_FEEDBACK_EVENT))}
        />
        <li>
          <InstallAppPopover
            trigger={
              <button type="button" className={listRowClass}>
                <span className="grid size-7 shrink-0 place-items-center text-accent">
                  <Download aria-hidden="true" className={iconClass} />
                </span>
                <span className="min-w-0 flex-1">{t.install}</span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted rtl:-scale-x-100" />
              </button>
            }
          />
        </li>
      </ListGroup>

      {hasOpenedTextSheet && <SettingsSheet open={isTextSheetOpen} onOpenChange={setIsTextSheetOpen} />}
    </>
  );
}
