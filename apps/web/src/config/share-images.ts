/**
 * Link-preview images (Open Graph / Twitter), 1200 × 630, in public/og/.
 * JPEG, not the designer's PNG: ~180 KB instead of ~490 KB, because
 * WhatsApp drops previews over about 300 KB.
 *
 * Alt text is English on purpose: it describes the image, and the image
 * itself is English.
 */
export const SHARE_IMAGES = {
  home: { path: "/og/home.jpg", alt: "Noor – Read the Quran. Practice with AI." },
  practice: { path: "/og/practice.jpg", alt: "Practise your Quran recitation with on-device AI on Noor" },
  learn: { path: "/og/learn.jpg", alt: "Learn to read the Quran on Noor" },
  surah: { path: "/og/surah.jpg", alt: "All 114 surahs of the Quran on Noor" },
  juz: { path: "/og/juz.jpg", alt: "All 30 juz of the Quran on Noor" },
  support: { path: "/og/support.jpg", alt: "Support Noor" },
  faq: { path: "/og/faq.jpg", alt: "Noor – questions and answers" },
} as const;

export type ShareImageKey = keyof typeof SHARE_IMAGES;

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;
