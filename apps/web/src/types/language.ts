export type TextDirection = "ltr" | "rtl";

export interface Language {
  code: string;
  nameEnglish: string;
  nameNative: string;
  flag: string;
  direction: TextDirection;
}
