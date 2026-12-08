import { addDays, daysBetween } from "./dates";

/**
 * Ramadan 1448 is expected to begin about 8 Feb 2027, subject to moon
 * sighting (spec). The reader confirms or changes the date for their region.
 */
export const RAMADAN = { year: 1448, startDate: "2027-02-08", days: 30 } as const;

/** Days until the 1st of Ramadan (0 on the day itself); negative once it has begun. */
export const daysUntilRamadan = (today: string) => daysBetween(today, RAMADAN.startDate);

/** Whether Ramadan is still ahead or under way on `today` (the Home card's season). */
export const isRamadanSeason = (today: string) => today !== "" && today <= addDays(RAMADAN.startDate, RAMADAN.days - 1);

/** A closed Home card stays hidden this long, then comes back (maintainer, 2026-12-08). */
export const HOME_CARD_SNOOZE_MS = 24 * 60 * 60 * 1000;

export const isSnoozed = (dismissedAt: number | null, now: number) => dismissedAt !== null && now - dismissedAt < HOME_CARD_SNOOZE_MS;

/** "Mon 1 Mar" in the reader's language. */
export function formatDay(date: string, locale: string, withYear = false) {
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) }).format(
    new Date(year, month - 1, day),
  );
}
