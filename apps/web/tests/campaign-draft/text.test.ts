import { expect, test } from "vitest";

import { draftOf, milo } from "./helpers";

// The same text as the template of the API, with a normal space (test_shelter_campaign_draft.py).
const rm1500 = "RM 1,500";

test("the en draft is the template with the facts of the shelter", () => {
  expect(draftOf(milo, "en")).toEqual([
    { part: "title", text: "Help Milo: Surgery on a broken leg", sources: ["animalName", "careNeed"] },
    { part: "story", text: "Milo is a cat. Age: 2 years.", sources: ["animalName", "species", "age"] },
    {
      part: "need",
      text: `The funding target is ${rm1500}. The money pays for: Surgery on a broken leg`,
      sources: ["target", "careNeed"],
    },
  ]);
});

test("the ms draft is the template with the facts of the shelter", () => {
  expect(draftOf({ ...milo, age: "" }, "ms")).toEqual([
    { part: "title", text: "Bantu Milo: Surgery on a broken leg", sources: ["animalName", "careNeed"] },
    { part: "story", text: "Milo ialah seekor kucing.", sources: ["animalName", "species"] },
    {
      part: "need",
      text: `Sasaran dana ialah ${rm1500}. Wang ini membayar untuk: Surgery on a broken leg`,
      sources: ["target", "careNeed"],
    },
  ]);
});

test("the story uses the species that the shelter chose, in each locale", () => {
  const story = (species: "cat" | "dog" | "other", locale: "en" | "ms") =>
    draftOf({ ...milo, species, age: "" }, locale)[1].text;
  expect(["cat", "dog", "other"].map((s) => story(s as "cat", "en"))).toEqual([
    "Milo is a cat.",
    "Milo is a dog.",
    "Milo is an animal.",
  ]);
  expect(["cat", "dog", "other"].map((s) => story(s as "cat", "ms"))).toEqual([
    "Milo ialah seekor kucing.",
    "Milo ialah seekor anjing.",
    "Milo ialah seekor haiwan.",
  ]);
  expect(draftOf(milo, "ms")[1].text).toBe("Milo ialah seekor kucing. Umur: 2 years.");
});
