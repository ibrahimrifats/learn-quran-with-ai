import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

const ornamentLayer = "absolute inset-[7px] rounded-[3px] border-[1.5px] border-gold";

function Ornament() {
  return (
    <span aria-hidden="true" className="relative size-9 flex-none max-tablet:hidden">
      <span className={ornamentLayer} />
      <span className={cn(ornamentLayer, "rotate-45")} />
    </span>
  );
}

export function SurahTitleBanner({ titleArabic }: { titleArabic: string }) {
  return (
    <div className="mb-2 flex items-center justify-center gap-4 rounded-lg border-[1.5px] border-gold bg-tint p-3 outline outline-1 -outline-offset-[7px] outline-gold tablet:px-5 tablet:py-4">
      <Ornament />

      <span
        lang="ar"
        dir="rtl"
        className={cn(
          "inline-flex max-w-full items-center rounded-full border border-gold bg-surface pt-0.5 pb-2 font-quran leading-[1.9] text-gold",
          layoutClasses.reader.bannerTitle,
        )}
      >
        {titleArabic}
      </span>

      <Ornament />
    </div>
  );
}
