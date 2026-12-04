import { ChevronLeft, ChevronRight, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Settings2 } from "lucide-react";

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
      <Button variant="quiet" size="iconSmall" aria-label={label} disabled>
        {children}
      </Button>
    );
  }

  return (
    <Button asChild variant="quiet" size="iconSmall">
      <LocaleLink href={routes.surah(slug)} aria-label={label}>
        {children}
      </LocaleLink>
    </Button>
  );
}

/**
 * Reader header (design): back on phones, the surah name with its Arabic
 * name and details, previous/next surah, and a settings button for text settings. On wide
 * screens the side navigation replaces Back, and two toggles show or hide
 * the surah list and the practice panel. Language and theme live in the
 * side navigation and the Settings tab.
 */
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
    <header className="flex items-center gap-2 pt-4 pb-2.5">
      <Button asChild variant="icon" size="icon" className="tablet:hidden">
        <LocaleLink href={routes.home} aria-label={text.reader.back}>
          <ChevronLeft aria-hidden="true" className="size-5 rtl:-scale-x-100" strokeWidth={2} />
        </LocaleLink>
      </Button>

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

      <div className="flex min-w-0 flex-1 items-center justify-center gap-1 tablet:justify-start">
        <SurahStepLink slug={previousSlug} label={text.reader.previousSurah}>
          <ChevronLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" strokeWidth={2} />
        </SurahStepLink>

        <div className="min-w-0 text-center tablet:text-start">
          <h1 className="truncate text-[17px] font-bold tablet:text-[22px]">
            {surah.nameTransliterated}{" "}
            <span lang="ar" dir="rtl" className="font-quran font-normal text-muted">
              {surah.nameArabic}
            </span>
          </h1>
          <p className="truncate text-xs text-muted">
            {text.reader.subtitle(surah.nameTranslated, surah.ayahCount, place, surah.juz)}
          </p>
        </div>

        <SurahStepLink slug={nextSlug} label={text.reader.nextSurah}>
          <ChevronRight aria-hidden="true" className="size-4 rtl:-scale-x-100" strokeWidth={2} />
        </SurahStepLink>
      </div>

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

      <Button variant="icon" size="icon" aria-label={text.reader.settings} onClick={onOpenSettings}>
        <Settings2 aria-hidden="true" className="size-[18px]" strokeWidth={2} />
      </Button>
    </header>
  );
}
