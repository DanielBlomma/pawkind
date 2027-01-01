import type { Loc } from "../b12t";

/** Facts and texts that are in no other data of the app. */
export const facts = { name: "Seroja", age: "7 minggu", care: "Jahitan telinga kiri", target: "41,735.50" };
export const typed = {
  en: { title: "Seroja hears again", story: "Seroja hid below a lorry, and she's brave.", need: "The stitches and the ear drops." },
  ms: { title: "Seroja mendengar semula", story: "Seroja bersembunyi di bawah lori, dan dia berani.", need: "Jahitan dan ubat titis telinga." },
};
export const parts = ["title", "story", "need"] as const;

/** The facts next to the three texts of step 3, in their sequence on the page. */
export const shownFacts = {
  en: [facts.name, facts.care, facts.name, "Cat", facts.age, "RM 41,735.50", facts.care],
  ms: [facts.name, facts.care, facts.name, "Kucing", facts.age, "RM 41,735.50", facts.care],
};

/** The facts and the texts that no request can have. */
export const campaignWords = (locale: Loc) =>
  [...Object.values(facts), "cat", shownFacts[locale][3], "41735", "41735.5", "vet.pdf", ...Object.values(typed[locale])];
