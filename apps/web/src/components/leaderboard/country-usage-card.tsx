import type { UiText } from "@/i18n/ui-text/build-ui-text";
import type { LeaderboardCountry } from "@/types/leaderboard";
import { cn } from "@/lib/utils";

import { BlurredValue } from "./blurred-value";
import { CountryFlag } from "./country-flag";
import { LEADERBOARD_GLASS_CARD } from "./leaderboard-styles";

interface CountryUsageCardProps {
  countries: readonly LeaderboardCountry[];
  locale: string;
  text: UiText["leaderboard"];
  className?: string;
}

export function CountryUsageCard({ countries, locale, text, className }: CountryUsageCardProps) {
  const regionNames = new Intl.DisplayNames([locale, "en"], { type: "region" });

  return (
    <section aria-labelledby="leaderboard-countries-heading" className={cn(LEADERBOARD_GLASS_CARD, className)}>
      <header className="mb-6 flex items-baseline justify-between gap-3">
        <div>
          <h2 id="leaderboard-countries-heading" className="flex items-center gap-2 text-xl font-bold tracking-tight text-black tablet:text-2xl">
            <span aria-hidden="true">🌍</span>
            <span>{text.countriesTitle}</span>
          </h2>
          <p className="mt-1 text-sm text-black/60">{text.countriesSubtitle}</p>
        </div>
        <span className="shrink-0 text-xs font-semibold tabular-nums text-black/55">
          Top {countries.length}
        </span>
      </header>

      <ol className="flex flex-col gap-4">
        {countries.map((country, index) => {
          const name = regionNames.of(country.code) ?? country.code;
          // Neutral stepped bar width so inspecting inline styles never leaks real counts.
          const sliderFill = Math.max(18, 92 - index * 8);

          return (
            <li key={country.code} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3 text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="w-5 shrink-0 text-xs font-semibold tabular-nums text-black/45">
                    {index + 1}
                  </span>
                  <CountryFlag code={country.code} />
                  <span className="truncate font-semibold text-black">{name}</span>
                </div>

                {/* Total count & percentage redacted from DOM and blurred */}
                <div className="flex shrink-0 items-center gap-2.5 text-end tabular-nums">
                  <BlurredValue placeholder="•••••" className="text-xs" />
                  <BlurredValue placeholder="••%" className="min-w-[3ch] text-xs font-bold" />
                </div>
              </div>

              {/* Black range-slider style progress bar */}
              <div
                aria-hidden="true"
                className="relative h-2 w-full rounded-full bg-black/10"
              >
                <div
                  className="relative h-full rounded-full bg-black transition-[width] duration-300"
                  style={{ width: `${sliderFill}%` }}
                >
                  <span
                    className="absolute end-0 top-1/2 size-3 -translate-y-1/2 translate-x-1/2 rounded-full bg-black rtl:-translate-x-1/2"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
