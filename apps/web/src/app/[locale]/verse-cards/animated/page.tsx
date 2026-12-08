import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { AnimatedStudioPage } from "@/components/verse-cards/animated/animated-studio-page";
import { routes } from "@/config/site-navigation";
import { services } from "@/data/services";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({
    locale,
    path: routes.verseCardAnimated(),
    title: `${text.verseCards.modes.animated} · ${text.verseCards.title}`,
    description: text.verseCards.metaDescription,
  });
}

/**
 * Full-screen Animated verse video studio: dedicated app route with no outer
 * sidebar or margins, staying static (reads ?ref= and preferences in browser).
 */
export default async function AnimatedVerseCardsPage() {
  const locale = await getLocale();
  const [surahs, defaultTranslationId] = await Promise.all([
    services.surahs.list(locale),
    services.translations.defaultTranslationId(locale),
  ]);

  return <AnimatedStudioPage surahs={surahs} defaultTranslationId={defaultTranslationId} />;
}
