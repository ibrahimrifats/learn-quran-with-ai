import { toJsonLdScript } from "@/lib/seo/json-ld";

/** Renders structured data on the server; ships no JavaScript to the browser. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdScript(data) }} />;
}
