const MB = 1024 * 1024;
const GB = 1024 * MB;

/**
 * "≈ 9 MB", "1.6 GB", in the reader's language (Intl unit formatting, so
 * Bengali gets Bengali digits and its own unit names).
 */
export function formatBytes(bytes: number, locale: string) {
  const [value, unit] = bytes >= GB ? [bytes / GB, "gigabyte"] : [bytes / MB, "megabyte"];
  // One decimal below 10 ("1.6 GB", "0.7 MB"), whole numbers above ("112 MB").
  const maximumFractionDigits = value < 10 ? 1 : 0;

  try {
    return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits }).format(value);
  } catch {
    return `${value.toFixed(maximumFractionDigits)} ${unit === "gigabyte" ? "GB" : "MB"}`;
  }
}
