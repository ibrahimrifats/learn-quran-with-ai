import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

const block = "animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none";

export default function SurahReaderLoading() {
  return (
    <div aria-busy="true" className={cn(layoutClasses.pageContainer, "@container py-3")}>
      <div className="flex items-center justify-between py-3">
        <div className={cn(block, "size-11 rounded-xl")} />
        <div className={cn(block, "h-11 w-48")} />
        <div className={cn(block, "h-11 w-24")} />
      </div>

      <div className="flex flex-wrap gap-3 py-3">
        <div className={cn(block, "h-[54px] w-full tablet:w-80")} />
        <div className={cn(block, "h-[54px] w-full tablet:w-64")} />
      </div>

      <div className={cn("mt-4 grid gap-6", layoutClasses.reader.layout)}>
        <div className={cn(block, "h-[640px] rounded-3xl")} />
        <div className={cn(block, "h-[420px] rounded-3xl max-desktop:hidden")} />
      </div>
    </div>
  );
}
