import type { Metadata } from "next";

import { ContentPage } from "@/components/content/content-page";
import { ISSUES_URL } from "@/config/project";
import { getServerUiText } from "@/i18n/ui-text/server";

export async function generateMetadata(): Promise<Metadata> {
  const text = await getServerUiText();
  return { title: text.faq.title, description: text.faq.subtitle };
}

/** JSON for <script>: "<" is escaped so the text can never close the script tag. */
function toJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export default async function FaqPage() {
  const text = await getServerUiText();
  const { items } = text.faq;

  // FAQPage structured data: lets search engines show these answers directly.
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <ContentPage title={text.faq.title} subtitle={text.faq.subtitle}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(structuredData) }} />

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
