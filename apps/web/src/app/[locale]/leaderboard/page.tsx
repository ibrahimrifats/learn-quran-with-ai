import type { Metadata } from "next";

import { AppShell } from "@/components/layout/app-shell";
import { CommunitySplitCard } from "@/components/leaderboard/community-split-card";
import { CountryUsageCard } from "@/components/leaderboard/country-usage-card";
import { PopularSurahsCard } from "@/components/leaderboard/popular-surahs-card";
import { SadaqahJariyahCard } from "@/components/leaderboard/sadaqah-jariyah-card";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { DEFAULT_LOCALE } from "@/lib/locale-path";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const text = await getServerUiText();
  return buildPageMetadata({
    locale: DEFAULT_LOCALE,
    locales: [DEFAULT_LOCALE],
    path: routes.leaderboard,
    title: text.leaderboard.title,
    description: text.leaderboard.subtitle,
    index: true,
  });
}

/**
 * Community Leaderboard (/leaderboard).
 *
 * Full pure white background with black typography and no extra component
 * borders or background boxes across all devices. All data flows through
 * `services` with server-side caching.
 */
export default async function LeaderboardPage() {
  const locale = DEFAULT_LOCALE;
  const [text, snapshot, surahs] = await Promise.all([
    getServerUiText(),
    services.leaderboard.getSnapshot(),
    services.surahs.list(locale),
  ]);

  const surahMap = new Map(surahs.map((surah) => [surah.number, surah]));

  return (
    <AppShell current={null} flush>
      <div className="flex-1 bg-white text-black">
        <main className={cn(layoutClasses.leaderboard.container, "flex flex-col gap-8 tablet:gap-10")}>
          {/* Hero header */}
          <header className="flex flex-col items-start gap-2.5">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tracking-wide uppercase text-black/60">
              <span className="inline-flex items-center gap-1.5 text-black">
                <span aria-hidden="true">🏆</span>
                <span>{text.leaderboard.badge}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true">{snapshot.isLiveAudience ? "●" : "◌"}</span>
                <span>{snapshot.isLiveAudience ? text.leaderboard.liveTag : text.leaderboard.sampleTag}</span>
              </span>
            </div>

            <h1 className={cn(layoutClasses.largeTitle, "text-black")}>
              {text.leaderboard.title}
            </h1>
            <p className="max-w-[620px] text-base leading-relaxed text-black/65 tablet:text-lg">
              {text.leaderboard.subtitle}
            </p>
          </header>

          {/* Single-column stack on every device */}
          <div className={layoutClasses.leaderboard.grid}>
            <CountryUsageCard
              countries={snapshot.topCountries}
              locale={locale}
              text={text.leaderboard}
            />
            <CommunitySplitCard
              text={text.leaderboard}
            />
            <SadaqahJariyahCard
              referrals={snapshot.referrals}
              text={text.leaderboard}
            />
            <PopularSurahsCard
              popularSurahs={snapshot.popularSurahs}
              surahMap={surahMap}
              text={text.leaderboard}
            />
          </div>

          <p className="text-center text-xs text-black/50">
            {text.leaderboard.previewNote}
          </p>
        </main>
      </div>
    </AppShell>
  );
}
