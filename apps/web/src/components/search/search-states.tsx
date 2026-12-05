"use client";

import { ArrowRight, Clock, Search, Sparkle, X } from "lucide-react";
import { Fragment, type ReactNode } from "react";

import { LocaleLink } from "@/components/navigation/locale-link";
import { routes } from "@/config/site-navigation";
import { useUiText } from "@/i18n/ui-text/client";
import type { SurahSummary } from "@/types/quran";

import { RowTile, SearchGroup, SearchHeading } from "./search-row";

const CHIP =
  "inline-flex h-11 shrink-0 items-center rounded-full border border-line bg-surface/80 px-3.5 text-sm font-medium text-text transition-colors duration-150 hover:bg-surface tablet:h-9";

/** Searches that fill the box when tapped (they don't navigate). */
function QueryChips({ queries, onPick, centered = false }: { queries: string[]; onPick: (query: string) => void; centered?: boolean }) {
  return (
    <div className={centered ? "flex flex-wrap justify-center gap-2" : "flex flex-wrap gap-2"}>
      {queries.map((query) => (
        <button key={query} type="button" data-search-option="" onClick={() => onPick(query)} className={CHIP}>
          {query}
        </button>
      ))}
    </div>
  );
}

/** Fills {first} and {second} in a template with bold examples, without HTML in the translation. */
function withExamples(template: string, examples: Record<string, string>): ReactNode {
  return template.split(/(\{\w+\})/).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    const example = key ? examples[key] : undefined;
    return example ? (
      // Not accent-coloured: green bold text reads as a link, and these aren't.
      <b key={i} className="font-semibold text-text tabular-nums">
        {example}
      </b>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    );
  });
}

interface SearchIdleProps {
  surahs: SurahSummary[];
  recent: string[];
  onPick: (query: string) => void;
  onRemoveRecent: (query: string) => void;
  onClearRecent: () => void;
}

/** The empty box (design "focused"): recent searches, ideas, and the ayah shortcut. */
export function SearchIdle({ surahs, recent, onPick, onRemoveRecent, onClearRecent }: SearchIdleProps) {
  const text = useUiText();
  // Built from the data, so every idea is in the visitor's language and always finds something.
  const ideas = [
    surahs[66]?.nameTransliterated,
    surahs[17]?.nameTranslated,
    "67",
    "2:255",
    text.search.juzTitle(30),
  ].filter((idea): idea is string => Boolean(idea));

  return (
    <div className="flex flex-col gap-4">
      {recent.length > 0 && (
        <section>
          <SearchHeading
            action={
              <button
                type="button"
                onClick={onClearRecent}
                className="min-h-9 rounded-full px-2 text-sm font-medium text-accent hover:bg-accent/5"
              >
                {text.search.clearRecent}
              </button>
            }
          >
            {text.search.recent}
          </SearchHeading>
          <SearchGroup>
            {recent.map((query) => (
              <div
                key={query}
                className="relative flex items-center gap-3.5 ps-3.5 pe-1.5 before:absolute before:start-16 before:end-0 before:top-0 before:h-px before:bg-line first:before:hidden"
              >
                <RowTile quiet>
                  <Clock className="size-[18px]" strokeWidth={1.9} />
                </RowTile>
                <button
                  type="button"
                  data-search-option=""
                  onClick={() => onPick(query)}
                  className="min-h-14 min-w-0 flex-1 truncate text-start text-base text-text"
                >
                  {query}
                </button>
                <button
                  type="button"
                  aria-label={text.search.removeRecent(query)}
                  onClick={() => onRemoveRecent(query)}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-2"
                >
                  <X aria-hidden="true" className="size-3.5" strokeWidth={2.2} />
                </button>
              </div>
            ))}
          </SearchGroup>
        </section>
      )}

      <section>
        <SearchHeading>{text.search.trySearching}</SearchHeading>
        <div className="px-1">
          <QueryChips queries={ideas} onPick={onPick} />
        </div>
      </section>

      {/* A plain hint, not a card: a boxed panel looked tappable and drew dead clicks.
          The examples it names are already tappable in the chips above. */}
      <p className="flex items-start gap-2 px-2 text-[13px] leading-[1.45] text-muted">
        <Sparkle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent" strokeWidth={2} />
        <span>
          <span className="font-semibold text-text">{text.search.tipTitle}.</span>{" "}
          {withExamples(text.search.tipBody, { first: "2:255", second: "36:1" })}
        </span>
      </p>
    </div>
  );
}

/** Nothing matched (design): what to try instead, and a way out. */
export function SearchNoResults({ query, surahs, onPick }: { query: string; surahs: SurahSummary[]; onPick: (query: string) => void }) {
  const text = useUiText();
  const ideas = [surahs[0]?.nameTransliterated, surahs[35]?.nameTransliterated, text.search.juzTitle(30), "2:255"].filter(
    (idea): idea is string => Boolean(idea),
  );

  return (
    <div className="flex flex-col items-center px-2 pt-8 pb-4 text-center tablet:pt-6">
      <span aria-hidden="true" className="flex size-[88px] items-center justify-center rounded-full bg-tint text-accent">
        <Search className="size-[38px]" strokeWidth={1.8} />
      </span>
      <h3 className="mt-5 text-[22px] font-bold tracking-[-0.02em] text-balance break-words">
        {text.search.noResultsTitle(query)}
      </h3>
      <p className="mt-2 max-w-[300px] text-[15px] leading-normal text-muted">{text.search.noResultsBody}</p>
      <div className="mt-5">
        <QueryChips queries={ideas} onPick={onPick} centered />
      </div>
      <LocaleLink
        href={routes.surahList}
        data-search-option=""
        className="mt-6 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-accent no-underline"
      >
        {text.search.browseAll}
        <ArrowRight aria-hidden="true" className="size-[15px] rtl:rotate-180" strokeWidth={1.9} />
      </LocaleLink>
    </div>
  );
}
