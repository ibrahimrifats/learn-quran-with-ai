import type { UiText } from "@/i18n/ui-text/build-ui-text";
import { cn } from "@/lib/utils";

import { BlurredValue } from "./blurred-value";
import { LEADERBOARD_GLASS_CARD } from "./leaderboard-styles";

interface CommunitySplitCardProps {
  text: UiText["leaderboard"];
  className?: string;
}

export function CommunitySplitCard({ text, className }: CommunitySplitCardProps) {
  return (
    <section aria-labelledby="leaderboard-community-heading" className={cn(LEADERBOARD_GLASS_CARD, className)}>
      <header className="mb-4">
        <h2 id="leaderboard-community-heading" className="flex items-center gap-2 text-lg font-bold tracking-tight text-black tablet:text-xl">
          <span aria-hidden="true">🤝</span>
          <span>{text.communityTitle}</span>
        </h2>
      </header>

      {/* Monochrome split bar (neutral placeholder fill so Inspect cannot leak percentages) */}
      <div
        aria-hidden="true"
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-black/10"
      >
        <div className="h-full w-3/5 rounded-full bg-black" />
      </div>

      {/* Brothers & Sisters on one single line, percentages redacted & blurred */}
      <div className="mt-3 flex items-center justify-between gap-3 text-sm font-semibold tabular-nums text-black tablet:text-base">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span aria-hidden="true">🧔</span>
          <BlurredValue placeholder="••%" className="font-bold" />
          <span>{text.byBrothers}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span aria-hidden="true">🧕</span>
          <BlurredValue placeholder="••%" className="font-bold" />
          <span>{text.bySisters}</span>
        </span>
      </div>
    </section>
  );
}
