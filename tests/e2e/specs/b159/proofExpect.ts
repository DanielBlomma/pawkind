import type { Loc } from "../b19/login";
import { savedFacts } from "./sourceLang";

type Fact = "animalName" | "species" | "age" | "careNeed" | "target";
type Facts = (typeof savedFacts)["en"];

// Fixed texts, not from the message files of the app. The target is RM 1,500 with a no-break space.
const fixed = {
  en: { animalName: "Name of the animal", species: "Type of animal", age: "Age", careNeed: "Care need", target: "Funding target", cat: "Cat" },
  ms: { animalName: "Nama haiwan", species: "Jenis haiwan", age: "Umur", careNeed: "Keperluan rawatan", target: "Sasaran dana", cat: "Kucing" },
};
// The source facts of each draft part, in the order of the page. Only age and care need are saved shelter text.
const order: [string, Fact[]][] = [
  ["nc-title-sources", ["animalName", "careNeed"]],
  ["nc-story-sources", ["animalName", "species", "age"]],
  ["nc-need-sources", ["target", "careNeed"]],
];
const savedText: Fact[] = ["age", "careNeed"];

/** Each source group: the labels in the page language, age and care need in the saved language. No age when empty. */
export function expectedGroups(saved: Loc, page: Loc, facts: Facts = savedFacts[saved]) {
  const label = fixed[page];
  const value = { animalName: facts.name, species: label.cat, age: facts.age, careNeed: facts.care, target: "RM\u00a01,500" };
  const item = (tag: string, text: string, lang: Loc) => ({ tag, text, lang, seen: true });
  return order.map(([id, list]) => ({
    id,
    items: list
      .filter((fact) => fact !== "age" || facts.age)
      .flatMap((fact) => [item("DT", label[fact], page), item("DD", value[fact], savedText.includes(fact) ? saved : page)]),
  }));
}
