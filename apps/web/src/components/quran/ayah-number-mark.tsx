import { toArabicIndicDigits } from "@/lib/format";

/**
 * End-of-ayah mark: the Arabic-Indic number between the ornate parentheses
 * ﴿ ﴾ (U+FD3F, U+FD3E), drawn by the Quran font, as in printed mushafs.
 * Written in the same order as the design (﴿٢﴾) inside the RTL Arabic text.
 */
export function AyahNumberMark({ number, reference }: { number: number; reference: string }) {
  return (
    <span
      role="img"
      aria-label={reference}
      className="ms-[0.3em] inline-block font-quran leading-none whitespace-nowrap text-gold"
    >
      {"﴿"}
      <span className="text-[0.7em] tabular-nums">{toArabicIndicDigits(number)}</span>
      {"﴾"}
    </span>
  );
}
