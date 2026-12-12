import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import type { UiText } from "@/i18n/ui-text/build-ui-text";
import type { LeaderboardPopularSurah } from "@/types/leaderboard";
import type { SurahSummary } from "@/types/quran";
import { cn } from "@/lib/utils";

import { BlurredValue } from "./blurred-value";
import { LEADERBOARD_GLASS_CARD } from "./leaderboard-styles";

interface PopularSurahsCardProps {
  popularSurahs: readonly LeaderboardPopularSurah[];
  surahMap: ReadonlyMap<number, SurahSummary>;
  text: UiText["leaderboard"];
  className?: string;
}

export function PopularSurahsCard({ popularSurahs, surahMap, text, className }: PopularSurahsCardProps) {
  return (
    <section aria-labelledby="leaderboard-surahs-heading" className={cn(LEADERBOARD_GLASS_CARD, className)}>
      <header className="mb-6">
        <h2 id="leaderboard-surahs-heading" className="flex items-center gap-2 text-xl font-bold tracking-tight text-black tablet:text-2xl">
          <span aria-hidden="true">📖</span>
          <span>{text.popularSurahsTitle}</span>
        </h2>
        <p className="mt-1 text-sm text-black/60">{text.popularSurahsSubtitle}</p>
      </header>

      <ol className="flex flex-col gap-4">
        {popularSurahs.map((item, index) => {
          const surah = surahMap.get(item.surahNumber);
          if (!surah) return null;

          // Neutral stepped bar width so inspecting inline styles never leaks real counts.
          const fill = Math.max(24, 94 - index * 9);

          return (
            <li key={item.surahNumber}>
              <LocaleLink
                href={routes.surah(surah.slug)}
                aria-label={text.openSurahLabel(surah.nameTransliterated)}
                className="group block bg-white text-black no-underline transition-opacity hover:opacity-75"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-5 shrink-0 text-xs font-bold tabular-nums text-black/45">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-black group-hover:underline">
                        {surah.nameTransliterated}
                      </p>
                      <p className="truncate text-xs text-black/55">
                        {surah.nameTranslated} · <BlurredValue placeholder="••••" /> {text.readsWord}
                      </p>
                    </div>
                  </div>

                  <span dir="rtl" lang="ar" className="shrink-0 font-arabic text-xl leading-none text-black">
                    {surah.nameArabic}
                  </span>
                </div>

                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full rounded-full bg-black transition-[width] duration-300"
                    style={{ width: `${fill}%` }}
                  />
                </div>
              </LocaleLink>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
