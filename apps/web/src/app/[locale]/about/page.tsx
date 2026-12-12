import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { ContentPage } from "@/components/content/content-page";
import { LocaleLink } from "@/components/navigation/locale-link";
import { CONTACT_EMAIL, REPOSITORY_URL } from "@/config/project";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({
    locale,
    path: routes.about,
    title: text.about.title,
    description: text.about.subtitle,
  });
}

export default async function AboutPage() {
  const text = await getServerUiText();

  return (
    <ContentPage title={text.about.title} subtitle={text.about.subtitle}>
      <p className="text-lg leading-relaxed">{text.about.intro}</p>

      {text.about.sections.map((section) => (
        <section key={section.heading} className="mt-10">
          <h2 className="font-heading text-xl font-semibold">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-3 text-base leading-relaxed text-muted">
              {paragraph}
            </p>
          ))}
        </section>
      ))}

      <section className="mt-12">
        <h2 className="font-heading text-xl font-semibold">{text.about.linksHeading}</h2>
        <ul className="mt-4 flex flex-col gap-2.5 text-base">
          <li>
            <a
              href={REPOSITORY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-accent hover:underline"
            >
              {text.about.sourceCode}
            </a>
          </li>
          <li>
            <LocaleLink href={routes.whoBuiltIt} className="font-medium text-accent hover:underline">
              {text.about.whoBuiltIt}
            </LocaleLink>
          </li>
          <li>
            <LocaleLink href={routes.privacy} className="font-medium text-accent hover:underline">
              {text.about.privacy}
            </LocaleLink>
          </li>
          <li>
            <LocaleLink href={routes.faq} className="font-medium text-accent hover:underline">
              {text.about.faq}
            </LocaleLink>
          </li>
          <li>
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-accent hover:underline">
              {text.about.contact} ({CONTACT_EMAIL})
            </a>
          </li>
        </ul>
      </section>
    </ContentPage>
  );
}
