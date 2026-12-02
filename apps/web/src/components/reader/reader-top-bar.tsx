import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Settings,
} from "lucide-react";

import { NoorLogo } from "@/components/brand/noor-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import type { SurahDetail } from "@/types/quran";

interface ReaderTopBarProps {
  surah: SurahDetail;
  previousSlug: string | null;
  nextSlug: string | null;
  onOpenSettings: () => void;
  isSurahListVisible: boolean;
  onToggleSurahList: () => void;
  isPanelVisible: boolean;
  /** Null in Read with AI / Memorize: the panel holds the mic, so it can't be hidden. */
  onTogglePanel: (() => void) | null;
}

function SurahStepLink({ slug, label, children }: { slug: string | null; label: string; children: React.ReactNode }) {
  if (!slug) {
    return (
      <Button variant="quiet" size="iconSmall" aria-label={label} disabled className="@max-[720px]:hidden">
        {children}
      </Button>
    );
  }

  return (
    <Button asChild variant="quiet" size="iconSmall" className="@max-[720px]:hidden">
      <LocaleLink href={routes.surah(slug)} aria-label={label}>
        {children}
      </LocaleLink>
    </Button>
  );
}

export function ReaderTopBar({
  surah,
  previousSlug,
  nextSlug,
  onOpenSettings,
  isSurahListVisible,
  onToggleSurahList,
  isPanelVisible,
  onTogglePanel,
}: ReaderTopBarProps) {
  const text = useUiText();
  const place = text.surahs.filters[surah.revelationPlace];

  return (
    // Container queries: the bar adapts to the reading area's width, which is
    // narrower than the screen when the surah sidebar is open on tablets.
    <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-4 @min-[720px]:grid-cols-[1fr_auto_1fr] @min-[720px]:gap-4">
      <div className="flex items-center gap-2">
        <Button asChild variant="icon" size="icon">
          <LocaleLink href={routes.home} aria-label={text.reader.back}>
            <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={2} />
          </LocaleLink>
        </Button>

        {/* The surah list only exists from tablet width, so its toggle too. */}
        <Button
          variant="icon"
          size="icon"
          aria-pressed={isSurahListVisible}
          aria-label={isSurahListVisible ? text.reader.hideSurahList : text.reader.showSurahList}
          onClick={onToggleSurahList}
          className="max-tablet:hidden"
        >
          {isSurahListVisible ? (
            <PanelLeftClose aria-hidden="true" className="size-[18px] rtl:-scale-x-100" strokeWidth={2} />
          ) : (
            <PanelLeftOpen aria-hidden="true" className="size-[18px] rtl:-scale-x-100" strokeWidth={2} />
          )}
        </Button>

        <NoorLogo compact className="ms-2 gap-2.5 @max-[720px]:hidden" />
      </div>

      <div className="flex items-center justify-center gap-2">
        <SurahStepLink slug={previousSlug} label={text.reader.previousSurah}>
          <ChevronUp aria-hidden="true" className="size-4" strokeWidth={2} />
        </SurahStepLink>

        <div className="min-w-0 text-center">
          <h1 className="font-heading text-lg font-semibold tracking-[-0.01em]">{surah.nameTransliterated}</h1>
          <p className="mt-0.5 truncate text-sm text-muted">
            {text.reader.subtitle(surah.nameTranslated, surah.ayahCount, place, surah.juz)}
          </p>
        </div>

        <SurahStepLink slug={nextSlug} label={text.reader.nextSurah}>
          <ChevronDown aria-hidden="true" className="size-4" strokeWidth={2} />
        </SurahStepLink>
      </div>

      <div className="flex items-center justify-end gap-2">
        {/* Switching here reloads this surah with the new language's translation. */}
        <LanguageSwitcher compact />

        <Button variant="icon" size="icon" aria-label={text.reader.searchInSurah} className="@max-[720px]:hidden">
          <Search aria-hidden="true" className="size-[18px]" strokeWidth={2} />
        </Button>

        <Button variant="icon" size="icon" aria-label={text.reader.bookmarks}>
          <Bookmark aria-hidden="true" className="size-[18px]" strokeWidth={2} />
        </Button>

        {onTogglePanel && (
          <Button
            variant="icon"
            size="icon"
            aria-pressed={isPanelVisible}
            aria-label={isPanelVisible ? text.reader.hidePanel : text.reader.showPanel}
            onClick={onTogglePanel}
            className="max-tablet:hidden"
          >
            {isPanelVisible ? (
              <PanelRightClose aria-hidden="true" className="size-[18px] rtl:-scale-x-100" strokeWidth={2} />
            ) : (
              <PanelRightOpen aria-hidden="true" className="size-[18px] rtl:-scale-x-100" strokeWidth={2} />
            )}
          </Button>
        )}

        <ThemeToggle className="@max-[720px]:hidden" />

        <Button variant="icon" size="icon" aria-label={text.reader.settings} onClick={onOpenSettings}>
          <Settings aria-hidden="true" className="size-[18px]" strokeWidth={2} />
        </Button>
      </div>
    </header>
  );
}
