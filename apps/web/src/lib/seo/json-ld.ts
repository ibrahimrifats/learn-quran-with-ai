import { absoluteUrl, SAME_AS, SITE_NAME, SITE_URL } from "./site-config";

/**
 * schema.org structured data (JSON-LD). It describes what is already
 * visible on the page, never more: no ratings, reviews or claims the page
 * does not show. Search engines and AI answers use it to name the site and
 * place a page in context; it does not guarantee rich results.
 */

type JsonLd = Record<string, unknown>;

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

export function organization(): JsonLd {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icons/icon-512.png"),
    sameAs: SAME_AS,
  };
}

export function website(description: string, locales: readonly string[]): JsonLd {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description,
    inLanguage: locales,
    publisher: { "@id": ORGANIZATION_ID },
  };
}

/** The installable web app. `price: "0"`: Search Console flags app markup without an offer. */
export function webApplication(description: string): JsonLd {
  return {
    "@type": "WebApplication",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any (web browser; installable as a PWA)",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@id": ORGANIZATION_ID },
  };
}

/** The published phone apps, so search and AI answers can name and link them. Empty before release. */
export function mobileApplications(description: string, stores: { appStoreUrl: string; playStoreUrl: string | null }): JsonLd[] {
  const listings = [
    { operatingSystem: "iOS", url: stores.appStoreUrl },
    { operatingSystem: "Android", url: stores.playStoreUrl },
  ];
  return listings
    .filter((listing) => listing.url)
    .map(({ operatingSystem, url }) => ({
      "@type": "MobileApplication",
      name: SITE_NAME,
      description,
      operatingSystem,
      url,
      installUrl: url,
      applicationCategory: "EducationalApplication",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": ORGANIZATION_ID },
    }));
}

export interface BreadcrumbItem {
  name: string;
  /** Absolute URL. */
  url: string;
}

export function breadcrumbs(items: BreadcrumbItem[]): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export interface FaqItem {
  q: string;
  a: string;
}

export function faqPage(items: FaqItem[]): JsonLd {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export interface LearningResourceInput {
  name: string;
  description: string;
  url: string;
  locale: string;
  educationalLevel?: "Beginner" | "Intermediate" | "Advanced";
  datePublished: string;
  dateModified: string;
  /** The qualified person who reviewed the content; shown on the page too. */
  reviewedBy?: string;
}

/**
 * For future guide pages (learn-quran-for-beginners and others). These need
 * a human author and a qualified reviewer before they exist (INVARIANTS 2).
 */
export function learningResource(input: LearningResourceInput): JsonLd {
  return {
    "@type": ["LearningResource", "Article"],
    headline: input.name,
    name: input.name,
    description: input.description,
    url: input.url,
    inLanguage: input.locale,
    isAccessibleForFree: true,
    ...(input.educationalLevel ? { educationalLevel: input.educationalLevel } : {}),
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    publisher: { "@id": ORGANIZATION_ID },
    ...(input.reviewedBy ? { reviewedBy: { "@type": "Person", name: input.reviewedBy } } : {}),
  };
}

/** One script for several entities, so they can reference each other by @id. */
export function graph(...nodes: JsonLd[]): JsonLd {
  return { "@context": "https://schema.org", "@graph": nodes };
}

/** JSON for a <script> tag: "<" is escaped so the text can never close the tag. */
export function toJsonLdScript(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
