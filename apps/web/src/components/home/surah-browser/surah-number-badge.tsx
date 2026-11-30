import { cn } from "@/lib/utils";

const diamondLayer =
  "absolute inset-[7px] rounded-[5px] border border-line-2 transition-colors group-hover:border-accent";

export function SurahNumberBadge({ number, className }: { number: number; className?: string }) {
  return (
    <div
      className={cn(
        "relative grid size-11 place-items-center text-sm font-semibold tabular-nums",
        className,
      )}
    >
      <span aria-hidden="true" className={diamondLayer} />
      <span aria-hidden="true" className={cn(diamondLayer, "rotate-45")} />
      <span className="relative">{number}</span>
    </div>
  );
}
