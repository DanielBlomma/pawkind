import type { Locale } from "../i18n/routing";

/**
 * Formats a date of the form YYYY-MM-DD as a long date, for example "12 December 2026" or "12 Disember 2026".
 * The region MY gives the Malaysian day-month-year sequence; the plain locale "en" gives "December 12, 2026".
 */
export function formatDate(date: string, locale: Locale): string {
  return new Intl.DateTimeFormat(`${locale}-MY`, { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/** The date (YYYY-MM-DD) of a moment in Malaysia, which is always UTC+8. The API keeps this date for an update (B-32). */
export function malaysiaDate(moment: Date): string {
  return new Date(moment.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);
}

/** The clock time (HH:MM, 24 hours) of a moment in Malaysia, which is always UTC+8 (B-32). */
export function malaysiaTime(moment: Date): string {
  return new Date(moment.getTime() + 8 * 3_600_000).toISOString().slice(11, 16);
}
