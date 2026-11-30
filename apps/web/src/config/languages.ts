import type { Language } from "@/types/language";

/**
 * Every interface language the site serves, one per translation family in
 * the data set (e.g. english_saheeh / english_rwwad → "en"). Codes are
 * ISO 639-1 where one exists, otherwise ISO 639-3; they become URL
 * prefixes (/bn/...), so they must stay stable once published.
 *
 * A neutral 🌐 is used where a language spans borders without one clear flag.
 */
export const SUPPORTED_LANGUAGES: Language[] = [
  { code: "en", nameEnglish: "English", nameNative: "English", flag: "🇺🇸", direction: "ltr" },
  { code: "ar", nameEnglish: "Arabic", nameNative: "العربية", flag: "🇸🇦", direction: "rtl" },
  { code: "aa", nameEnglish: "Afar", nameNative: "Qafaraf", flag: "🇩🇯", direction: "ltr" },
  { code: "sq", nameEnglish: "Albanian", nameNative: "Shqip", flag: "🇦🇱", direction: "ltr" },
  { code: "am", nameEnglish: "Amharic", nameNative: "አማርኛ", flag: "🇪🇹", direction: "ltr" },
  { code: "tw", nameEnglish: "Asante Twi", nameNative: "Asante Twi", flag: "🇬🇭", direction: "ltr" },
  { code: "as", nameEnglish: "Assamese", nameNative: "অসমীয়া", flag: "🇮🇳", direction: "ltr" },
  { code: "az", nameEnglish: "Azerbaijani", nameNative: "Azərbaycanca", flag: "🇦🇿", direction: "ltr" },
  { code: "bm", nameEnglish: "Bambara", nameNative: "Bamanankan", flag: "🇲🇱", direction: "ltr" },
  { code: "bn", nameEnglish: "Bengali", nameNative: "বাংলা", flag: "🇧🇩", direction: "ltr" },
  { code: "ceb", nameEnglish: "Bisaya (Cebuano)", nameNative: "Binisaya", flag: "🇵🇭", direction: "ltr" },
  { code: "bs", nameEnglish: "Bosnian", nameNative: "Bosanski", flag: "🇧🇦", direction: "ltr" },
  { code: "zh", nameEnglish: "Chinese", nameNative: "中文", flag: "🇨🇳", direction: "ltr" },
  { code: "hr", nameEnglish: "Croatian", nameNative: "Hrvatski", flag: "🇭🇷", direction: "ltr" },
  { code: "nl", nameEnglish: "Dutch", nameNative: "Nederlands", flag: "🇳🇱", direction: "ltr" },
  { code: "fr", nameEnglish: "French", nameNative: "Français", flag: "🇫🇷", direction: "ltr" },
  { code: "ff", nameEnglish: "Fula", nameNative: "Fulfulde", flag: "🇸🇳", direction: "ltr" },
  { code: "de", nameEnglish: "German", nameNative: "Deutsch", flag: "🇩🇪", direction: "ltr" },
  { code: "ha", nameEnglish: "Hausa", nameNative: "Hausa", flag: "🇳🇬", direction: "ltr" },
  { code: "hi", nameEnglish: "Hindi", nameNative: "हिन्दी", flag: "🇮🇳", direction: "ltr" },
  { code: "id", nameEnglish: "Indonesian", nameNative: "Bahasa Indonesia", flag: "🇮🇩", direction: "ltr" },
  { code: "ja", nameEnglish: "Japanese", nameNative: "日本語", flag: "🇯🇵", direction: "ltr" },
  { code: "kn", nameEnglish: "Kannada", nameNative: "ಕನ್ನಡ", flag: "🇮🇳", direction: "ltr" },
  { code: "km", nameEnglish: "Khmer", nameNative: "ខ្មែរ", flag: "🇰🇭", direction: "ltr" },
  { code: "rw", nameEnglish: "Kinyarwanda", nameNative: "Ikinyarwanda", flag: "🇷🇼", direction: "ltr" },
  { code: "rn", nameEnglish: "Kirundi", nameNative: "Ikirundi", flag: "🇧🇮", direction: "ltr" },
  { code: "ckb", nameEnglish: "Kurdish (Sorani)", nameNative: "کوردی", flag: "🌐", direction: "rtl" },
  { code: "ky", nameEnglish: "Kyrgyz", nameNative: "Кыргызча", flag: "🇰🇬", direction: "ltr" },
  { code: "ln", nameEnglish: "Lingala", nameNative: "Lingála", flag: "🇨🇩", direction: "ltr" },
  { code: "lt", nameEnglish: "Lithuanian", nameNative: "Lietuvių", flag: "🇱🇹", direction: "ltr" },
  { code: "mk", nameEnglish: "Macedonian", nameNative: "Македонски", flag: "🇲🇰", direction: "ltr" },
  { code: "mdh", nameEnglish: "Maguindanao", nameNative: "Magindanawn", flag: "🇵🇭", direction: "ltr" },
  { code: "ml", nameEnglish: "Malayalam", nameNative: "മലയാളം", flag: "🇮🇳", direction: "ltr" },
  { code: "mos", nameEnglish: "Mooré", nameNative: "Mooré", flag: "🇧🇫", direction: "ltr" },
  { code: "om", nameEnglish: "Oromo", nameNative: "Afaan Oromoo", flag: "🇪🇹", direction: "ltr" },
  { code: "ps", nameEnglish: "Pashto", nameNative: "پښتو", flag: "🇦🇫", direction: "rtl" },
  { code: "fa", nameEnglish: "Persian", nameNative: "فارسی", flag: "🇮🇷", direction: "rtl" },
  { code: "pt", nameEnglish: "Portuguese", nameNative: "Português", flag: "🇧🇷", direction: "ltr" },
  { code: "pa", nameEnglish: "Punjabi", nameNative: "ਪੰਜਾਬੀ", flag: "🇮🇳", direction: "ltr" },
  { code: "sr", nameEnglish: "Serbian", nameNative: "Српски", flag: "🇷🇸", direction: "ltr" },
  { code: "si", nameEnglish: "Sinhala", nameNative: "සිංහල", flag: "🇱🇰", direction: "ltr" },
  { code: "so", nameEnglish: "Somali", nameNative: "Soomaali", flag: "🇸🇴", direction: "ltr" },
  { code: "es", nameEnglish: "Spanish", nameNative: "Español", flag: "🇪🇸", direction: "ltr" },
  { code: "sw", nameEnglish: "Swahili", nameNative: "Kiswahili", flag: "🇹🇿", direction: "ltr" },
  { code: "sv", nameEnglish: "Swedish", nameNative: "Svenska", flag: "🇸🇪", direction: "ltr" },
  { code: "tl", nameEnglish: "Tagalog", nameNative: "Tagalog", flag: "🇵🇭", direction: "ltr" },
  { code: "tg", nameEnglish: "Tajik", nameNative: "Тоҷикӣ", flag: "🇹🇯", direction: "ltr" },
  { code: "ta", nameEnglish: "Tamil", nameNative: "தமிழ்", flag: "🇮🇳", direction: "ltr" },
  { code: "te", nameEnglish: "Telugu", nameNative: "తెలుగు", flag: "🇮🇳", direction: "ltr" },
  { code: "th", nameEnglish: "Thai", nameNative: "ไทย", flag: "🇹🇭", direction: "ltr" },
  { code: "tr", nameEnglish: "Turkish", nameNative: "Türkçe", flag: "🇹🇷", direction: "ltr" },
  { code: "ur", nameEnglish: "Urdu", nameNative: "اردو", flag: "🇵🇰", direction: "rtl" },
  { code: "ug", nameEnglish: "Uyghur", nameNative: "ئۇيغۇرچە", flag: "🌐", direction: "rtl" },
  { code: "uz", nameEnglish: "Uzbek", nameNative: "Oʻzbekcha", flag: "🇺🇿", direction: "ltr" },
  { code: "vi", nameEnglish: "Vietnamese", nameNative: "Tiếng Việt", flag: "🇻🇳", direction: "ltr" },
  { code: "yo", nameEnglish: "Yoruba", nameNative: "Yorùbá", flag: "🇳🇬", direction: "ltr" },
];

export const SUPPORTED_LOCALE_CODES = SUPPORTED_LANGUAGES.map((language) => language.code);
