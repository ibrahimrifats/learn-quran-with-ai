/**
 * Calendar days as "YYYY-MM-DD" strings in the reader's own time zone.
 * Day arithmetic goes through UTC noon, so daylight-saving changes can never
 * make a day 23 or 25 hours long and shift a count by one.
 */

const DAY_MS = 86_400_000;

export function localDate(ms: number): string {
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const utcNoon = (date: string) => Date.parse(`${date}T12:00:00Z`);

export const addDays = (date: string, days: number) => new Date(utcNoon(date) + days * DAY_MS).toISOString().slice(0, 10);

export const daysBetween = (from: string, to: string) => Math.round((utcNoon(to) - utcNoon(from)) / DAY_MS);

/** Epoch ms of local midnight at the start of `date`. */
export function startOfLocalDay(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).getTime();
}

export const isDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = utcNoon(value);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
};
