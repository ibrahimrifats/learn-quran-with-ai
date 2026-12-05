import type { Metadata } from "next";
import { locale as getLocale } from "next/root-params";

import { ContentPage } from "@/components/content/content-page";
import { JsonLd } from "@/components/seo/json-ld";
import { ISSUES_URL } from "@/config/project";
import { routes } from "@/config/site-navigation";
import { getServerUiText } from "@/i18n/ui-text/server";
import { faqPage, graph } from "@/lib/seo/json-ld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [text, locale] = await Promise.all([getServerUiText(), getLocale()]);
  return buildPageMetadata({
    locale,
    path: routes.faq,
    title: text.faq.title,
    description: text.faq.subtitle,
    image: "faq",
  });
}

export default async function FaqPage() {
  const text = await getServerUiText();
  const { items } = text.faq;

  // FAQPage structured data: the same questions and answers shown below.
  const structuredData = graph(faqPage(items));

  return (
    <ContentPage title={text.faq.title} subtitle={text.faq.subtitle}>
      <JsonLd data={structuredData} />

      {/* Native <details>: open/close works with no JavaScript and is keyboard accessible. */}
      <div className="divide-y divide-line border-y border-line">
        {items.map((item) => (
          <details key={item.q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
              {item.q}
              <span aria-hidden="true" className="text-2xl leading-none text-muted transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-3 text-base leading-relaxed text-muted">{item.a}</p>
          </details>
        ))}
      </div>

      <p className="mt-10 text-base">
        <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
          {text.faq.contact}
        </a>
      </p>
    </ContentPage>
  );
}
