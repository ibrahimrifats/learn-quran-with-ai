import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { ContentPage } from "@/components/content/content-page";
import { ISSUES_URL, PRIVACY_POLICY_UPDATED } from "@/config/project";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({
    locale,
    path: routes.privacy,
    title: text.privacy.title,
    description: text.privacy.intro,
  });
}

export default async function PrivacyPage() {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);

  // The date in the visitor's language, e.g. "2 December 2026" / "২ ডিসেম্বর, ২০২৬".
  const updated = new Intl.DateTimeFormat([locale, "en"], { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${PRIVACY_POLICY_UPDATED}T00:00:00Z`),
  );

  return (
    <ContentPage title={text.privacy.title} subtitle={text.privacy.updated(updated)}>
      <p className="text-lg leading-relaxed">{text.privacy.intro}</p>

      {text.privacy.sections.map((section) => (
        <section key={section.heading} className="mt-10">
          <h2 className="font-heading text-xl font-semibold">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-3 text-base leading-relaxed text-muted">
              {paragraph}
            </p>
          ))}
        </section>
      ))}

      <p className="mt-12 text-base">
        <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
          {text.privacy.contact}
        </a>
      </p>
    </ContentPage>
  );
}
