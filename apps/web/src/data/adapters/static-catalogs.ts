import type { LanguageCatalog } from "@/data/ports/quran-ports";
import type { Language } from "@/types/language";

/**
 * Languages from code (src/config/languages.ts). They define the URL routes,
 * so they stay in code rather than a database (see docs/architecture.md).
 */
export class StaticLanguageCatalog implements LanguageCatalog {
  constructor(private readonly languages: Language[]) {}

  async list(): Promise<Language[]> {
    return this.languages;
  }
}
