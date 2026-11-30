import { toArabicIndicDigits } from "@/lib/format";

export function AyahNumberMark({ number, reference }: { number: number; reference: string }) {
  return (
    <span
      aria-label={reference}
      className="ms-[0.45em] inline-flex size-[1.6em] items-center justify-center rounded-full border-[1.5px] border-gold align-middle font-sans text-[0.5em] leading-none text-gold tabular-nums"
    >
      {toArabicIndicDigits(number)}
    </span>
  );
}
