import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

const block = "animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none";

export default function AyahTafseerLoading() {
  return (
    <div
      aria-busy="true"
      className={cn(layoutClasses.pageContainer, layoutClasses.tafseerPage.column, "pt-20 pb-16")}
    >
      <div className={cn(block, "h-5 w-40")} />
      <div className={cn(block, "mt-4 h-10 w-72")} />
      <div className={cn(block, "mt-6 h-56 rounded-3xl")} />
      <div className={cn(block, "mt-8 h-7 w-32")} />
      <div className={cn(block, "mt-4 h-28")} />
    </div>
  );
}
