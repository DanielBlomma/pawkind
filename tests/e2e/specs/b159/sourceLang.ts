import { formatMoney } from "../../../../apps/web/lib/money";
import { luna } from "../b12t-flow";
import { texts, type Loc } from "../b19/login";

/** The facts of Luna with an age and a care need in the language of the saved draft. */
export const savedFacts = {
  en: { ...luna, age: "2 years", care: "Leg surgery" },
  ms: { ...luna, age: "2 tahun", care: "Pembedahan kaki" },
};

/** The rows of the source facts of title, story and need, sorted: age and care need keep the saved language. */
export function expectedRows(saved: Loc, page: Loc) {
  const t = texts[page].NewCampaign;
  const f = savedFacts[saved];
  const row = (label: string, value: string, valueLang: Loc) => ({ label, value, labelLang: page, valueLang, seen: true });
  const name = row(t.animalNameLabel, f.name, page);
  const care = row(t.careNeedLabel, f.care, saved);
  const target = row(t.targetTerm, formatMoney(Number(f.target.replace(",", "")), page), page);
  return sortRows([name, row(t.speciesLegend, t.species.cat, page), row(t.ageTerm, f.age, saved), name, care, target, care]);
}

export function sortRows<T>(rows: T[]): T[] {
  return [...rows].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}
