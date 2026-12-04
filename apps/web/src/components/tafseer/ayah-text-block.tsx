import { AyahNumberMark } from "@/components/quran/ayah-number-mark";
import { cn } from "@/lib/utils";
import type { Ayah } from "@/types/quran";

interface AyahTextBlockProps {
  ayah: Ayah;
  reference: string;
  size?: "default" | "large";
  className?: string;
}

export function AyahTextBlock({ ayah, reference, size = "default", className }: AyahTextBlockProps) {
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
    </div>
  );
}
