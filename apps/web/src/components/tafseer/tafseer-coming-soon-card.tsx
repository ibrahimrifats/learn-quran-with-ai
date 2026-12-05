import { ArrowRight, LoaderCircle, Moon, Sparkle } from "lucide-react";

import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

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

/** The painted night scene from the share images (public/brand, 928×520, 65 KB). */
const SCENE_SRC = "/brand/night-scene-card.jpg";

/**
 * "Your language isn't here yet, but another one is." The night-scene card
 * from the Noor share images: it is always dark, in both themes, because it
 * is a picture of the night sky, so its colours are fixed brand colours
 * (ink #0B0F17, warm white #F3EEE6, amber #E9A066), not theme tokens.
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
    <div className="relative isolate flex min-h-[404px] flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[#0B0F17] text-[#F3EEE6]">
      <NightScene />

      <span className="absolute start-5 top-5 inline-flex h-7 items-center gap-2 rounded-full border border-white/18 bg-white/10 px-3 backdrop-blur-md backdrop-saturate-130">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[#E9A066] motion-safe:animate-pulse" />
        <span className="text-[11px] font-semibold tracking-[0.12em] uppercase">{text.tafseer.comingSoonBadge}</span>
      </span>

      {/* Pushed to the bottom, over the dark end of the scene's fade. */}
      <div className="mt-auto flex flex-col px-7 pt-40 pb-[22px]">
        <h3 className="font-display text-[28px] leading-[1.1] font-normal tablet:text-[32px]">
          {text.tafseer.comingSoonInTitle(ownLanguage)}
        </h3>
        <p className="mt-2 max-w-md text-sm leading-normal text-[#F3EEE6]/70">{text.tafseer.availableIn(availableList)}</p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          {choices.map((choice) => {
            const isLoading = loadingCode === choice.code;
            return (
              <button
                key={choice.code}
                type="button"
                disabled={isBusy}
                onClick={() => onLoad(choice.code)}
                className={cn(
                  "group inline-flex h-10 items-center gap-2 rounded-full border border-[#E9A066]/45 px-[18px] text-sm font-medium text-[#F3EEE6]",
                  "bg-linear-to-b from-[#E9A066]/28 to-[#E9A066]/8 transition-[background,border-color,transform] duration-200",
                  "hover:border-[#E9A066]/70 hover:from-[#E9A066]/38 hover:to-[#E9A066]/14 active:scale-[0.97]",
                  "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#E9A066]/80",
                  "disabled:opacity-60 disabled:active:scale-100 motion-reduce:transition-none",
                )}
              >
                {isLoading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />}
                {isLoading ? text.tafseer.loading : text.tafseer.readIn(choice.name)}
                {!isLoading && (
                  <ArrowRight
                    aria-hidden="true"
                    className="size-3.5 transition-transform group-hover:translate-x-[3px] rtl:rotate-180 rtl:group-hover:-translate-x-[3px]"
                    strokeWidth={2}
                  />
                )}
              </button>
            );
          })}
        </div>

        {hasFailed && (
          <p role="alert" className="mt-3 text-sm text-[#FCA5A5]">
            {text.tafseer.loadFailed}
          </p>
        )}

        <div className="mt-[22px] flex items-center justify-between gap-4 text-[13px] text-[#F3EEE6]/72">
          <span className="inline-flex items-center gap-[7px] font-display text-[17px] text-[#F3EEE6]">
            <Moon aria-hidden="true" className="size-[15px] text-[#E9A066]" strokeWidth={1.8} />
            {text.brand.name}
          </span>
          <span className="inline-flex min-w-0 items-center gap-[9px]">
            <span className="truncate text-[#F3EEE6]">{availableList}</span>
            <Sparkle aria-hidden="true" className="size-2.5 shrink-0 fill-current text-[#F3EEE6]/60" strokeWidth={0} />
            <span className="truncate">{ownLanguage}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/** Night sky photo fading into the card's ink, with fine film grain on top. Decorative. */
function NightScene() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {/* eslint-disable-next-line @next/next/no-img-element -- one small static JPEG under a fade; next/image would add a wrapper and a resize round-trip for no gain. */}
      <img src={SCENE_SRC} alt="" decoding="async" className="absolute inset-x-0 top-0 h-[260px] w-full object-cover" />
      <div className="absolute inset-x-0 top-0 h-[262px] bg-[linear-gradient(180deg,rgba(11,15,23,0)_38%,rgba(11,15,23,0.75)_75%,#0B0F17_100%)]" />
      <svg className="absolute inset-0 size-full opacity-[0.26]">
        <filter id="tafseer-card-grain">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.3 0 0 0 -0.5" />
        </filter>
        <rect width="100%" height="100%" filter="url(#tafseer-card-grain)" />
      </svg>
    </div>
  );
}
