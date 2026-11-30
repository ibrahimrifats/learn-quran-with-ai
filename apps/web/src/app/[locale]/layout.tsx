import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";

import { LocaleProvider } from "@/components/navigation/locale-link";
import { LanguageProvider } from "@/components/providers/language-provider";
import { ServiceWorkerRegister } from "@/components/pwa/service-worker-register";
import { quranRepository } from "@/data/quran-repository";
import { getUiText, hasUiText } from "@/i18n/ui-text";
import { cn } from "@/lib/utils";

import { fontVariables } from "../fonts";
import "../globals.css";

const text = getUiText();

export const metadata: Metadata = {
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
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#07090b",
};

export async function generateStaticParams() {
  const languages = await quranRepository.getLanguages();
  return languages.map((language) => ({ locale: language.code }));
}

export default async function LocaleRootLayout({ children }: LayoutProps<"/[locale]">) {
  const [locale, languages] = await Promise.all([getLocale(), quranRepository.getLanguages()]);

  const language = languages.find((item) => item.code === locale);
  if (!language) notFound();

  // Flip to RTL only once the interface itself is translated; RTL with
  // English labels reads worse than LTR. Quran text sets its own dir="rtl".
  const direction = hasUiText(locale) ? language.direction : "ltr";

  return (
    <html lang={locale} dir={direction} data-theme="dark" className={cn(fontVariables, "h-full")}>
      <body className="flex min-h-full flex-col safe-area-y">
        <LocaleProvider locale={locale}>
          <LanguageProvider languages={languages}>{children}</LanguageProvider>
        </LocaleProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
