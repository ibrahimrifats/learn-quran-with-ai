/**
 * "12 min", "1 hr 20 min" in the visitor's language, from Intl, so no
 * translation strings are needed. Formatters are cached per locale: creating
 * Intl objects is far costlier than using them.
 */
const cache = new Map<string, { hour: Intl.NumberFormat; minute: Intl.NumberFormat; list: Intl.ListFormat }>();

function formatters(locale: string) {
  let entry = cache.get(locale);
  if (!entry) {
    const unit = (unit: "hour" | "minute") => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" });
    entry = { hour: unit("hour"), minute: unit("minute"), list: new Intl.ListFormat(locale, { type: "unit", style: "narrow" }) };
    cache.set(locale, entry);
  }
  return entry;
}

export function formatDuration(seconds: number, locale: string): string {
  const { hour, minute, list } = formatters(locale);
  const totalMinutes = Math.floor(Math.max(0, seconds) / 60);
  if (totalMinutes < 60) return minute.format(totalMinutes);

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? hour.format(hours) : list.format([hour.format(hours), minute.format(minutes)]);
}
