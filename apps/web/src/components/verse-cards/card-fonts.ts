import {
  Amiri,
  Aref_Ruqaa,
  Cormorant_Garamond,
  Courier_Prime,
  Crimson_Text,
  Hind_Siliguri,
  Inter,
  Noto_Serif_Bengali,
  Playfair_Display,
  Scheherazade_New,
} from "next/font/google";

/*
 * The fonts the verse cards are designed in (spec §4; all OFL). Self-hosted
 * by Next.js, so they come from our own origin: the PNG export can read and
 * embed them, which a third-party font host would block. Imported only by
 * the verse-cards page, so no other page downloads them, and not preloaded:
 * a card waits for its fonts before it is exported (export-card.ts).
 * next/font needs literal options in every call, hence the repetition.
 *
 * The app already loads Amiri Quran (--font-amiri-quran) for the reader;
 * the cards reuse it.
 */
const inter = Inter({ display: "swap", preload: false, subsets: ["latin"], variable: "--card-font-inter" });
const amiri = Amiri({ display: "swap", preload: false, subsets: ["arabic", "latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--card-font-amiri" });
const crimson = Crimson_Text({ display: "swap", preload: false, subsets: ["latin", "latin-ext"], weight: ["400", "600"], style: ["normal", "italic"], variable: "--card-font-crimson" });
const hindSiliguri = Hind_Siliguri({ display: "swap", preload: false, subsets: ["bengali", "latin"], weight: ["400", "500", "600"], variable: "--card-font-hind-siliguri" });
const notoSerifBengali = Noto_Serif_Bengali({ display: "swap", preload: false, subsets: ["bengali"], variable: "--card-font-noto-serif-bengali" });
const scheherazade = Scheherazade_New({ display: "swap", preload: false, subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--card-font-scheherazade" });
const arefRuqaa = Aref_Ruqaa({ display: "swap", preload: false, subsets: ["arabic"], weight: ["400", "700"], variable: "--card-font-aref-ruqaa" });
const cormorant = Cormorant_Garamond({ display: "swap", preload: false, subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--card-font-cormorant" });
const playfair = Playfair_Display({ display: "swap", preload: false, subsets: ["latin"], style: ["normal", "italic"], variable: "--card-font-playfair" });
const courier = Courier_Prime({ display: "swap", preload: false, subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--card-font-courier" });

const FONTS = [inter, amiri, crimson, hindSiliguri, notoSerifBengali, scheherazade, arefRuqaa, cormorant, playfair, courier];

/** Put on the verse-cards page's root: every card inside can use the variables. */
export const cardFontVariables = FONTS.map((font) => font.variable).join(" ");

/** The real (hashed) family names, to wait for before exporting. */
export const cardFontFamilies = FONTS.map((font) => font.style.fontFamily);
