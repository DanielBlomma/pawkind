import { formatDate } from "../../../../apps/web/lib/date";
import { formatMoney } from "../../../../apps/web/lib/money";

/** The dashboard texts of B-52 as literal strings, so that a run on the old code fails on the page. */
export const texts = {
  en: { title: "Donations", demo: "Demo", sim: "Simulated", none: "No donations yet.", raised: "Raised" },
  ms: { title: "Derma", demo: "Demo", sim: "Simulasi", none: "Belum ada derma.", raised: "Terkumpul" },
} as const;
export type Locale = keyof typeof texts;

/** Each language at each width of the proof. */
export const cases = (["en", "ms"] as const).flatMap((locale) => [1280, 390].map((width) => ({ locale, width })));

/** The seed donations (date, amount) of the published campaigns of paws-haven-kl, newest first. */
export const seed: Record<string, [string, number][]> = {
  "milo-vaccines": [["2026-12-12", 50], ["2026-12-08", 20], ["2026-12-06", 50]],
  "putih-food": [],
  "max-sterilisation": [["2026-12-11", 100], ["2026-12-09", 60], ["2026-12-08", 50]],
};

/** One row as cell texts: a seed row is Demo, a new row is Simulated with the UTC day of today. */
export const demoRow = (locale: Locale, [date, amount]: [string, number]) =>
  [formatDate(date, locale), texts[locale].demo, formatMoney(amount, locale)];
export const simRow = (locale: Locale, amount: number) =>
  [formatDate(new Date().toISOString().slice(0, 10), locale), texts[locale].sim, formatMoney(amount, locale)];
