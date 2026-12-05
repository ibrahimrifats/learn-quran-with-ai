import { Globe } from "lucide-react";

import { FLAGS_PATH, flagCountryCode } from "@/lib/flag-country";
import { cn } from "@/lib/utils";
import type { Language } from "@/types/language";

/**
 * The language's flag as a small SVG image, so it looks the same everywhere.
 * Flag emoji don't work on Windows (it shows the letters "GH"). Languages
 * without one clear country (🌐) get the globe icon.
 */
export function LanguageFlag({ language, className }: { language: Language; className?: string }) {
  const code = flagCountryCode(language.flag);

  if (!code) return <Globe aria-hidden="true" className={cn("size-[18px]", className)} strokeWidth={2} />;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- a few-hundred-byte static SVG: next/image would add work, not save any.
    <img
      src={`${FLAGS_PATH}/${code}.svg`}
      alt=""
      width={21}
      height={14}
      loading="lazy"
      decoding="async"
      className={cn("h-3.5 w-[21px] shrink-0 rounded-[3px] object-cover ring-1 ring-black/10", className)}
    />
  );
}
