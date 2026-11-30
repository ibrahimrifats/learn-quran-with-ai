import type { SurahDetail } from "@/types/quran";
import { MOCK_SURAH_LIST } from "./surah-list";

const AL_FATIHAH_AYAT = [
  {
    textArabic: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
    translation: "In the name of Allah, the Beneficent, the Merciful.",
  },
  {
    textArabic: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ",
    translation: "Praise be to Allah, Lord of the Worlds,",
  },
  {
    textArabic: "ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
    translation: "The Beneficent, the Merciful.",
  },
  {
    textArabic: "مَٰلِكِ يَوْمِ ٱلدِّينِ",
    translation: "Owner of the Day of Judgment,",
  },
  {
    textArabic: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",
    translation: "Thee (alone) we worship; Thee (alone) we ask for help.",
  },
  {
    textArabic: "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ",
    translation: "Show us the straight path,",
  },
  {
    textArabic:
      "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ",
    translation:
      "The path of those whom Thou hast favoured; Not (the path) of those who earn Thine anger nor of those who go astray.",
  },
];

export const MOCK_SURAH_DETAILS: SurahDetail[] = [
  {
    ...MOCK_SURAH_LIST[0],
    titleArabic: "سُورَةُ ٱلْفَاتِحَةِ",
    translationSource: "Marmaduke Pickthall",
    ayat: AL_FATIHAH_AYAT.map((ayah, index) => ({ number: index + 1, ...ayah })),
  },
];
