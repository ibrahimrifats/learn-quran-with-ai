import { AyahNotes } from "@/components/quran/ayah-notes";
import { AyahNumberMark } from "@/components/quran/ayah-number-mark";
import { TranslationSource } from "@/components/quran/translation-source";
import { cn } from "@/lib/utils";
import type { Ayah } from "@/types/quran";

interface AyahTextBlockProps {
  ayah: Ayah;
  /** Which translation the ayah is in, and its credit line. */
  source: { translationId: string; translationSource: string };
  reference: string;
  size?: "default" | "large";
  className?: string;
}

export function AyahTextBlock({ ayah, source, reference, size = "default", className }: AyahTextBlockProps) {
  return (
    <div className={className}>
      <p
        lang="ar"
        dir="rtl"
        className={cn(
          "pb-2 text-right font-quran leading-[2.6]",
          size === "large" ? "text-[30px] tablet:text-[40px]" : "text-[26px] tablet:text-[30px]",
        )}
      >
        {ayah.textArabic}
        <AyahNumberMark number={ayah.number} reference={reference} />
      </p>

      <p dir="auto" className="mt-3 text-start text-[15px] leading-relaxed text-muted tablet:text-base">
        {ayah.translation}
      </p>
      <AyahNotes footnotes={ayah.footnotes} />
      <TranslationSource translationId={source.translationId} credit={source.translationSource} className="mt-2" />
    </div>
  );
}
