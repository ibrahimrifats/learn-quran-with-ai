import { Sparkle } from "lucide-react";
import { preload } from "react-dom";

import { LoopingVideo } from "@/components/media/looping-video";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

const HERO_VIDEO_SRC = "/quran-hero-720p.webm";
// 1280 wide like the video, WebP: about 108 KB instead of the 514 KB JPG.
const HERO_POSTER_SRC = "/quran-hero-poster.webp";

/** The id of the surah list below the hero, for "Browse surahs". */
export const SURAH_LIST_ANCHOR_ID = "surahs";

/**
 * Home hero: the looping Quran video behind the headline. Always dark (its
 * own data-theme), whatever the visitor's theme, so the white text reads on
 * the video. It fades into the page background at the bottom.
 */
export async function HeroSection({ children }: { children?: React.ReactNode }) {
  const text = await getServerUiText();

  // The poster is the home page's largest paint (LCP). Without this the
  // browser finds it only once the <video> is parsed, behind fonts and scripts.
  preload(HERO_POSTER_SRC, { as: "image", fetchPriority: "high", type: "image/webp" });

  return (
    <header data-theme="dark" className="relative overflow-hidden bg-black text-text">
      <LoopingVideo
        src={HERO_VIDEO_SRC}
        poster={HERO_POSTER_SRC}
        className="absolute inset-0 block size-full bg-black object-contain object-top tablet:object-cover tablet:object-[50%_40%]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-black/50 tablet:bg-[radial-gradient(ellipse_44%_58%_at_50%_48%,rgb(0_0_0/0.85)_25%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-b from-transparent to-black"
      />

      {/* The navbar sits on the video. */}
      <div className="relative">{children}</div>

      <div className={cn(layoutClasses.pageContainer, layoutClasses.hero.content, "relative text-center")}>
        <h1
          className={cn(
            "mx-auto leading-[1.04] font-bold tracking-[-0.035em] text-balance",
            layoutClasses.hero.title,
          )}
        >
          {text.hero.titleLine1}
          <br />
          {text.hero.titleLine2}
        </h1>

        <p className={cn("mx-auto mt-5 text-lg leading-[1.55] text-pretty text-muted", layoutClasses.hero.subtitle)}>
          {text.hero.subtitle}
        </p>

        <div className={layoutClasses.hero.actions}>
          <Button asChild variant="gradient" size="large">
            <LocaleLink href={routes.practice}>
              <Sparkle aria-hidden="true" className="size-5" fill="currentColor" strokeWidth={0} />
              {text.hero.practiceAction}
              <span className="rounded-full bg-black/18 px-2 py-[3px] text-xs font-bold">{text.hero.freeBadge}</span>
            </LocaleLink>
          </Button>

          <Button asChild variant="ghost" size="large">
            <a href={`#${SURAH_LIST_ANCHOR_ID}`}>{text.hero.browseAction}</a>
          </Button>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm text-muted">
          {text.hero.stats.map((stat) => (
            <span key={stat.label}>
              <strong className="font-semibold text-text">{stat.value}</strong> {stat.label}
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}
