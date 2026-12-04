import { ArrowRight, BookOpen, LoaderCircle, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useUiText } from "@/i18n/ui-text/client";

import { GrainBackdrop } from "./grain-backdrop";

interface LanguageChoice {
  code: string;
  name: string;
}

interface TafseerComingSoonCardProps {
  ownLanguage: string;
  /** "Bangla", or "Bangla and Urdu". */
  availableList: string;
  choices: LanguageChoice[];
  loadingCode: string | null;
  hasFailed: boolean;
  onLoad: (code: string) => void;
}

/**
 * "Your language isn't here yet, but another one is." A calm card with a
 * soft grain-gradient backdrop, so the dead end feels like an invitation:
 * the primary button is large, glowing and points forward.
 */
export function TafseerComingSoonCard({
  ownLanguage,
  availableList,
  choices,
  loadingCode,
  hasFailed,
  onLoad,
}: TafseerComingSoonCardProps) {
  const text = useUiText();
  const isBusy = loadingCode !== null;

  return (
    <div className="relative isolate overflow-hidden rounded-3xl border border-line-2">
      <GrainBackdrop />

      <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line-2 bg-surface/70 px-3 py-1 text-xs font-semibold tracking-wide text-accent uppercase backdrop-blur">
          <Sparkles aria-hidden="true" className="size-3.5" />
          {text.tafseer.comingSoonBadge}
        </span>

        <span className="grid size-14 place-items-center rounded-2xl bg-surface/80 text-accent shadow-elevation backdrop-blur">
          <BookOpen aria-hidden="true" className="size-7" strokeWidth={1.75} />
        </span>

        <h3 className="max-w-md font-heading text-xl font-semibold tablet:text-2xl">
          {text.tafseer.comingSoonInTitle(ownLanguage)}
        </h3>

        <p className="max-w-md text-[15px] leading-relaxed text-muted">{text.tafseer.availableIn(availableList)}</p>

        <div className="mt-2 flex flex-wrap justify-center gap-3">
          {choices.map((choice) => {
            const isLoading = loadingCode === choice.code;
            return (
              <Button
                key={choice.code}
                variant="gradient"
                size="large"
                disabled={isBusy}
                onClick={() => onLoad(choice.code)}
                className="group px-7 shadow-[0_10px_30px_-8px_var(--accent)] hover:-translate-y-0.5 motion-reduce:transition-none"
              >
                {isLoading ? (
                  <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
                ) : (
                  <BookOpen aria-hidden="true" className="size-5" strokeWidth={2} />
                )}
                {isLoading ? text.tafseer.loading : text.tafseer.readIn(choice.name)}
                {!isLoading && (
                  <ArrowRight
                    aria-hidden="true"
                    className="size-5 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                  />
                )}
              </Button>
            );
          })}
        </div>

        {hasFailed && (
          <p role="alert" className="text-sm text-bad">
            {text.tafseer.loadFailed}
          </p>
        )}
      </div>
    </div>
  );
}
