import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";
import { Suspense } from "react";

import { AccountSyncStarter } from "@/components/account/account-sync-starter";
import { ClarityScript } from "@/components/analytics/clarity-script";
import { GoogleAnalyticsScript } from "@/components/analytics/google-analytics-script";
import { FeedbackHost } from "@/components/feedback/feedback-host";
import { LocaleProvider } from "@/components/navigation/locale-link";
import { OfflinePackStarter } from "@/components/offline/offline-pack-starter";
import { LastSeenTracker } from "@/components/profile/last-seen-tracker";
import { ProfileDetailsPrompt } from "@/components/profile/profile-details-prompt";
import { RamadanSyncStarter } from "@/components/ramadan/ramadan-sync-starter";
import { HtmlPreferencesSync } from "@/components/providers/html-preferences-sync";
import { LanguageProvider } from "@/components/providers/language-provider";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { APP_STORE_URL, appStoreId } from "@/config/app-stores";
import { services } from "@/data/services";
import { UiTextProvider } from "@/i18n/ui-text/client";
import { getServerUiText, loadMessages } from "@/i18n/ui-text/server";
import { readerSettingsInitScript } from "@/lib/reader/reader-settings-dom";
import { shareImage } from "@/lib/seo/metadata";
import { SITE_NAME, SITE_URL } from "@/lib/seo/site-config";
import { THEME_COLORS, themeInitScript } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { fontVariables } from "../fonts";
import "../globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);

  const storeId = appStoreId(APP_STORE_URL);

  return {
    // Makes every relative URL in metadata (canonical, og:url, og:image) absolute.
    metadataBase: new URL(SITE_URL),
    // Pages without their own metadata (sign-in, 404) still get a preview image.
    openGraph: { type: "website", siteName: SITE_NAME, locale, images: [shareImage("home")] },
    twitter: { card: "summary_large_image", images: [shareImage("home").url] },
    title: {
      default: `${text.brand.name} · ${text.hero.titleLine1} ${text.hero.titleLine2}`,
      template: `%s · ${text.brand.name}`,
    },
    description: text.brand.description,
    applicationName: text.brand.name,
    appleWebApp: {
      capable: true,
      title: text.brand.name,
      statusBarStyle: "black-translucent",
    },
    formatDetection: { telephone: false },
    // iPhone Safari offers the app; only once it is in the store.
    ...(storeId ? { itunes: { appId: storeId } } : {}),
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Day mode is the default; the inline theme script switches it for dark.
  themeColor: THEME_COLORS.light,
};

export async function generateStaticParams() {
  const languages = await services.languages.list();
  return languages.map((language) => ({ locale: language.code }));
}

export default async function LocaleRootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  const [languages, { messages, isTranslated }] = await Promise.all([services.languages.list(), loadMessages(locale)]);

  const language = languages.find((item) => item.code === locale);
  if (!language) notFound();

  // Flip to RTL only once the interface itself is translated; RTL with
  // English labels reads worse than LTR. Quran text sets its own dir="rtl".
  const direction = isTranslated ? language.direction : "ltr";

  return (
    // suppressHydrationWarning: the theme script sets data-theme before React
    // loads, so <html> intentionally differs from the server HTML.
    <html lang={locale} dir={direction} className={cn(fontVariables, "h-full")} suppressHydrationWarning>
      <head>
        {/* Both run before paint: theme and reader settings, with no flash and no server cookie read. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript + readerSettingsInitScript }} />
      </head>
      <body className="flex min-h-full flex-col safe-area-y">
        <LocaleProvider locale={locale}>
          <HtmlPreferencesSync />
          <UiTextProvider locale={locale} messages={messages}>
            <LanguageProvider languages={languages}>
              {children}
              {/* Caches the whole Quran in this language for offline reading; asks first after a language switch. */}
              <OfflinePackStarter />
            </LanguageProvider>
            {/* Signed-in extras: render nothing for visitors, never shift the layout. */}
            <LastSeenTracker />
            <RamadanSyncStarter />
            <AccountSyncStarter />
            <ProfileDetailsPrompt />
            {/* Inside the text provider: both read pathname, unknown while a page's shell is prerendered. */}
            <Suspense fallback={null}>
              <FeedbackHost />
              <ServiceWorkerRegister />
            </Suspense>
          </UiTextProvider>
        </LocaleProvider>
        <ClarityScript />
        <GoogleAnalyticsScript />
      </body>
    </html>
  );
}
