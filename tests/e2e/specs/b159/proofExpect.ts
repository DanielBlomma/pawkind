import { formatMoney } from "../../../../apps/web/lib/money";
import { texts, type Loc } from "../b19/login";
import { savedFacts } from "./sourceLang";

type Fact = "animalName" | "species" | "age" | "careNeed" | "target";
type Facts = (typeof savedFacts)["en"];
type Group = { id: string; items: { tag: string }[] };

// The source facts of each draft part, in the order of the page. Only age and care need are saved shelter text.
const order: [string, Fact[]][] = [
  ["nc-title-sources", ["animalName", "careNeed"]],
  ["nc-story-sources", ["animalName", "species", "age"]],
  ["nc-need-sources", ["target", "careNeed"]],
];
const savedText: Fact[] = ["age", "careNeed"];

/** Each source group: the labels in the page language, age and care need in the saved language. No age when empty. */
export function expectedGroups(saved: Loc, page: Loc, facts: Facts = savedFacts[saved]) {
  const t = texts[page].NewCampaign;
  const label = { animalName: t.animalNameLabel, species: t.speciesLegend, age: t.ageTerm, careNeed: t.careNeedLabel, target: t.targetTerm };
  const money = formatMoney(Number(facts.target.replace(",", "")), page);
  const value = { animalName: facts.name, species: t.species.cat, age: facts.age, careNeed: facts.care, target: money };
  const item = (tag: string, text: string, lang: Loc, attr: Loc | null) => ({ tag, text, lang, attr, seen: true });
  return order.map(([id, list]) => ({
    id,
    items: list
      .filter((fact) => fact !== "age" || facts.age)
      .flatMap((fact) => {
        const own = savedText.includes(fact);
        return [item("DT", label[fact], page, null), item("DD", value[fact], own ? saved : page, own ? saved : null)];
      }),
  }));
}

/** Only the labels (DT) or only the values (DD) of each group. */
export const only = <G extends Group>(groups: G[], tag: "DT" | "DD") =>
  groups.map(({ id, items }) => ({ id, items: items.filter((item) => item.tag === tag) }));
