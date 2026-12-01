import { BookOpen, Home } from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { LoopingVideo } from "@/components/media/looping-video";
import { LocaleLink } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { cn } from "@/lib/utils";

import { BackButton } from "./back-button";

const NOT_FOUND_VIDEO_SRC = "/404-loop-1080p.webm";
const NOT_FOUND_POSTER_SRC = "/404-poster.jpg";

interface NotFoundScreenProps {
  title?: string;
  body?: string;
  showBrowseSurahs?: boolean;
}

export async function NotFoundScreen({ title, body, showBrowseSurahs = false }: NotFoundScreenProps) {
  const text = await getServerUiText();

  return (
    <>
      <SiteHeader />

      <main
        className={cn(
          layoutClasses.pageContainer,
          layoutClasses.notFound.column,
          "flex flex-1 flex-col items-center pt-6 pb-20 text-center tablet:pt-10",
        )}
      >
        <div className="glass w-full overflow-hidden rounded-[28px] bg-black p-0">
          <LoopingVideo
            src={NOT_FOUND_VIDEO_SRC}
            poster={NOT_FOUND_POSTER_SRC}
            className="block aspect-video w-full bg-black object-cover"
          />
        </div>

        <h1 className="mt-8 font-heading text-[28px] leading-tight font-bold tracking-[-0.02em] tablet:text-[34px]">
          {title ?? text.notFound.title}
        </h1>

        <p className="mt-3 max-w-md text-base leading-relaxed text-pretty text-muted">
          {body ?? text.notFound.body}
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 tablet:w-auto tablet:flex-row">
          <BackButton label={text.notFound.back} />

          <Button asChild variant="gradient" size="large">
            <LocaleLink href={routes.home}>
              <Home aria-hidden="true" className="size-[18px]" strokeWidth={2} />
              {text.notFound.home}
            </LocaleLink>
          </Button>

          {showBrowseSurahs && (
            <Button asChild variant="glass" size="large">
              <LocaleLink href={routes.surahList}>
                <BookOpen aria-hidden="true" className="size-[18px]" strokeWidth={2} />
                {text.notFound.browseSurahs}
              </LocaleLink>
            </Button>
          )}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
