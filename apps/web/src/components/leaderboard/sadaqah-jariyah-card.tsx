import type { UiText } from "@/i18n/ui-text/build-ui-text";
import type { LeaderboardReferral } from "@/types/leaderboard";
import { cn } from "@/lib/utils";

import { BlurredValue } from "./blurred-value";
import { LEADERBOARD_GLASS_CARD } from "./leaderboard-styles";

interface SadaqahJariyahCardProps {
  referrals: readonly LeaderboardReferral[];
  text: UiText["leaderboard"];
  className?: string;
}

const RANK_EMOJIS = ["🥇", "🥈", "🥉"] as const;
const REDACTED_NAMES = ["••••••••", "••••••", "•••••••", "••••••••", "•••••••"] as const;

export function SadaqahJariyahCard({ referrals, text, className }: SadaqahJariyahCardProps) {
  return (
    <section aria-labelledby="leaderboard-sadaqah-heading" className={cn(LEADERBOARD_GLASS_CARD, className)}>
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="leaderboard-sadaqah-heading" className="flex items-center gap-2 text-xl font-bold tracking-tight text-black tablet:text-2xl">
            <span aria-hidden="true">🌿</span>
            <span>{text.sadaqahTitle}</span>
          </h2>
          <p className="mt-1 text-sm text-black/60">{text.sadaqahSubtitle}</p>
        </div>

        <span dir="rtl" lang="ar" className="shrink-0 font-arabic text-lg font-semibold text-black">
          {text.sadaqahArabic}
        </span>
      </header>

      <ol className="flex flex-col gap-5">
        {referrals.map((entry, index) => {
          const badge = RANK_EMOJIS[index] ?? "✨";
          const namePlaceholder = REDACTED_NAMES[index % REDACTED_NAMES.length];

          return (
            <li key={entry.id} className="bg-white">
              <div className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-0.5 shrink-0 text-xl leading-none">
                  {badge}
                </span>
                <div className="min-w-0 flex-1">
                  {/* Name redacted from DOM and blurred */}
                  <p className="text-base font-bold text-black">
                    <BlurredValue placeholder={namePlaceholder} />
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-black/65">
                    {text.fromLinkJoined}{" "}
                    <BlurredValue placeholder="••+" className="font-semibold" /> {text.brothersWord}{" "}
                    {text.andWord}{" "}
                    <BlurredValue placeholder="••" className="font-semibold" /> {text.sistersWord}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold tabular-nums text-black">
                    <span className="inline-flex items-center gap-1">
                      <span aria-hidden="true">🧔</span>
                      <BlurredValue placeholder="••+" />
                      <span>{text.brothersWord}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-black/75">
                      <span aria-hidden="true">🧕</span>
                      <BlurredValue placeholder="••" />
                      <span>{text.sistersWord}</span>
                    </span>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
