import { Sparkle } from "lucide-react";
import { preload } from "react-dom";

import { LoopingVideo } from "@/components/media/looping-video";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

// Both 1280×720 VP9 (~1.6–1.9 MB). Posters are WebP: 1280 wide, plus a
// 640-wide copy for phones (8 / 23 KB instead of 44 / 108 KB), since the
// poster is the home page's LCP and phones show it about 412 px wide.
const HERO_VIDEO_SRC = { light: "/quran-hero-light-720p.webm", dark: "/quran-hero-720p.webm" };
const LIGHT_POSTER = { phone: "/quran-hero-light-poster-640.webp", wide: "/quran-hero-light-poster.webp" };

// The same breakpoint as Tailwind's `tablet:` (641px), so each preload fetches
// exactly the file the CSS background below uses. "display-mode: browser":
// the installed app hides the hero on phones (layoutClasses.home). No commas:
// a preload goes out as an HTTP Link header, where a comma splits the header.
const PHONE_MEDIA = "(display-mode: browser) and (max-width: 640.98px)";
const WIDE_MEDIA = "(min-width: 641px)";

// Positioned identically for both the immediate LCP poster <img> and the decorative video above it.
const VIDEO_FRAME_CLASS =
  "absolute inset-0 size-full object-contain object-top tablet:object-cover tablet:object-[50%_40%]";

/** The id of the surah list below the hero, for "Browse surahs". */
export const SURAH_LIST_ANCHOR_ID = "surahs";

/**
 * Home hero: the looping Quran video behind the headline. Each theme has its
 * own video (white background by day, black by night), and both are in the
 * HTML because the theme is only known in the browser (see lib/theme.ts); CSS
 * shows one. It fades into the page background at the bottom.
 */
export async function HeroSection({ children }: { children?: React.ReactNode }) {
  // The count comes from the translation manifest, so it stays true as translations are added.
  const [text, translations] = await Promise.all([getServerUiText(), services.translations.list()]);

  // The poster is the home page's largest paint (LCP). Without this the
  // browser finds it only once the CSS is applied. Only day mode's: it is the
  // default theme, and a preload can't see <html data-theme>. Night readers
  // (an opt-in) get theirs from the CSS a little later.
  for (const [href, media] of [
    [LIGHT_POSTER.phone, PHONE_MEDIA],
    [LIGHT_POSTER.wide, WIDE_MEDIA],
  ] as const) {
    preload(href, { as: "image", fetchPriority: "high", type: "image/webp", media });
  }

  return (
    // Day: a soft tint band, and the white-background video is multiplied
    // onto it, so white becomes the tint and nothing glares (isolate keeps the
    // blend inside the header). Night: black, as before.
    <header className="relative isolate overflow-hidden bg-(--hero-tint) text-text dark:bg-black">
      {/* Immediate LCP poster images: discovered in initial HTML with high priority for default day mode. */}
      <picture className="block dark:hidden" aria-hidden="true">
        <source media={WIDE_MEDIA} srcSet={LIGHT_POSTER.wide} type="image/webp" />
        <img
          src={LIGHT_POSTER.phone}
          alt=""
          width={640}
          height={360}
          fetchPriority="high"
          decoding="async"
          className={cn(VIDEO_FRAME_CLASS, "mix-blend-multiply")}
        />
      </picture>
      <picture className="hidden dark:block" aria-hidden="true">
        <source media={WIDE_MEDIA} srcSet="/quran-hero-poster.webp" type="image/webp" />
        <img
          src="/quran-hero-poster-640.webp"
          alt=""
          width={640}
          height={360}
          fetchPriority="low"
          decoding="async"
          className={VIDEO_FRAME_CLASS}
        />
      </picture>

      <LoopingVideo
        src={HERO_VIDEO_SRC.light}
        className={cn(VIDEO_FRAME_CLASS, "block mix-blend-multiply dark:hidden")}
      />
      <LoopingVideo
        src={HERO_VIDEO_SRC.dark}
        className={cn(VIDEO_FRAME_CLASS, "hidden dark:block")}
      />

      <div aria-hidden="true" className="hero-veil pointer-events-none absolute inset-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-b from-transparent to-bg"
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
            {/* Picking a surah is the first step of practice, so stay on home and scroll to the list. */}
            <a href={`#${SURAH_LIST_ANCHOR_ID}`}>
              <Sparkle aria-hidden="true" className="size-5" fill="currentColor" strokeWidth={0} />
              {text.hero.practiceAction}
              <span className="rounded-full bg-black/18 px-2 py-[3px] text-xs font-bold">{text.hero.freeBadge}</span>
            </a>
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
          {translations.length > 0 && (
            <span>
              <strong className="font-semibold text-text">{translations.length}</strong> {text.hero.translationsLabel}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
