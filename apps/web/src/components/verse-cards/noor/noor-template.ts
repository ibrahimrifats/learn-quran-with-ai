import { countArabicLetters, fitSize, roomFactor, toArabicDigits } from "@/lib/verse-cards/fit";
import { NOOR_HEIGHTS, SITE_LABEL, type CardOptions, type CardVerse } from "@/lib/verse-cards/card-types";
import { renderTemplate, type TemplateValues } from "@/lib/verse-cards/template-engine";

/** One card as imported from the design canvas (noor-templates.generated.ts). */
export interface NoorTemplateSource {
  number: number;
  name: string;
  /** Sizing numbers from the card's script: Arabic and translation max/min/reference sizes, fonts. */
  T: Record<string, number | string>;
  html: string;
}

const num = (T: NoorTemplateSource["T"], key: string) => Number(T[key]);

/** Ticket (card 09): the perforated outline, from the card's script. */
function ticketValues(h: number) {
  const tw = 940;
  const th = Math.round(h * 0.6);
  const r = 13;
  const n = Math.floor((th - 60) / 40);
  const gap = (th - n * 2 * r) / (n + 1);
  const nr = 22;
  let d = `M0 0 H${tw / 2 - nr} A${nr} ${nr} 0 0 0 ${tw / 2 + nr} 0 H${tw} `;
  let y = 0;
  for (let i = 0; i < n; i++) {
    y += gap;
    d += `V${y.toFixed(1)} A${r} ${r} 0 0 0 ${tw} ${(y + 2 * r).toFixed(1)} `;
    y += 2 * r;
  }
  d += `V${th} H${tw / 2 + nr} A${nr} ${nr} 0 0 0 ${tw / 2 - nr} ${th} H0 `;
  y = th;
  for (let i = 0; i < n; i++) {
    y -= gap;
    d += `V${y.toFixed(1)} A${r} ${r} 0 0 0 0 ${(y - 2 * r).toFixed(1)} `;
    y -= 2 * r;
  }
  return { ticketPath: `${d}Z`, ticketH: th };
}

/** Mihrab (card 16): the pointed arch window, from the card's script. */
function archValues(h: number) {
  const aw = 880;
  const ah = h - 72 - 64 - 34 - 34;
  const top = 300;
  const arch = (inset: number) => {
    const L = inset;
    const R = aw - inset;
    const B = ah - inset;
    const T0 = inset + 6;
    const sh = top - inset;
    return (
      `M${L} ${B} V${T0 + sh} C${L} ${T0 + sh * 0.35} ${aw / 2 - 120} ${T0 + 40} ${aw / 2} ${T0}` +
      ` C${aw / 2 + 120} ${T0 + 40} ${R} ${T0 + sh * 0.35} ${R} ${T0 + sh} V${B} Z`
    );
  };
  return { archH: ah, archPath: arch(2), archInner: arch(18), archTextTop: Math.round(top * 0.55) };
}

const EXTRAS: Record<number, (h: number) => TemplateValues> = {
  9: ticketValues,
  16: archValues,
  19: (h) => ({ splitH: Math.round(h * 0.4) }),
};

/**
 * The values a Noor card draws, computed exactly as the design's script does
 * (spec §3): fitted sizes, the last word kept with the ayah marker, the
 * marker's Arabic digits and the reference line.
 */
export function noorValues(source: NoorTemplateSource, verse: CardVerse, options: CardOptions): TemplateValues {
  const { T } = source;
  const translation = options.showTranslation ? verse.translation.trim() : "";
  const showTr = translation.length > 0;
  const trLang = verse.translationLanguage === "bn" ? "bn" : "en";
  const h = NOOR_HEIGHTS[options.ratio];
  const room = roomFactor(h);

  // The spec's fitted sizes, then the reader's text size (slider, 70–130%).
  const scale = options.textScale;
  const arSize = Math.round(
    fitSize(countArabicLetters(verse.arabic), num(T, "arMax") * (showTr ? num(T, "arTrK") : 1) * room, num(T, "arMin"), num(T, "arRef")) * scale,
  );
  const trSize = Math.round(fitSize(translation.length, num(T, "trMax") * room, num(T, "trMin"), num(T, "trRef")) * (trLang === "bn" ? 0.94 : 1) * scale);
  // "family; font-style: italic" → the reader's translation font first when chosen (card-frame.tsx sets the variable).
  const [trFamily, ...trRest] = String(trLang === "bn" ? T.bnFont : T.enFont).split(";");
  const trFont = [`var(--card-translation-font, ${trFamily.trim()})`, ...trRest].join(";");

  // The last word and the marker share one unbreakable span: the marker never starts a line alone.
  const words = verse.arabic.trim().split(/\s+/);
  const arTail = words.pop() ?? "";
  const refText = `${verse.surah}:${verse.ayah}`;

  return {
    h,
    arHead: words.length ? `${words.join(" ")} ` : "",
    arTail,
    arSize,
    showTr,
    translation,
    trLang,
    trSize,
    trFont,
    trLh: trLang === "bn" ? 1.6 : 1.38,
    mk: Math.round(arSize * 0.9),
    mkFont: Math.round(arSize * 0.37),
    ayahAr: toArabicDigits(verse.ayah),
    showMarker: options.showMarker,
    showSurah: options.showSurah,
    surahEn: verse.surahEn,
    surahAr: verse.surahAr,
    refText,
    refLine: `${verse.surahEn} · ${refText}`,
    site: SITE_LABEL,
    ...EXTRAS[source.number]?.(h),
  };
}

export const renderNoorCard = (source: NoorTemplateSource, verse: CardVerse, options: CardOptions) =>
  renderTemplate(source.html, noorValues(source, verse, options));
