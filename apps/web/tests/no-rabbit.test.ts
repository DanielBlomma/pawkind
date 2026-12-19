// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

import { animals, campaignViews } from "../lib/campaigns";

// B-77: PawKind is for dogs and cats only (#2742). "arnab" is the Malay word for rabbit.
const web = join(__dirname, "..");
const files = [
  join(web, "../../services/api/app/seed/demo_fixtures.json"),
  join(web, "messages/en.json"),
  join(web, "messages/ms.json"),
  ...readdirSync(join(web, "lib"), { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".ts"))
    .map((name) => join(web, "lib", name)),
];

test.each(files)("%s has no rabbit and no arnab", (file) => {
  expect(readFileSync(file, "utf8")).not.toMatch(/rabbit|arnab/i);
});

test("the demo drawings and the demo animals are only cats and dogs", () => {
  expect(readdirSync(join(web, "public/demo")).sort()).toEqual(["cat.svg", "dog.svg"]);
  expect(new Set(animals.map((animal) => animal.species))).toEqual(new Set(["cat", "dog"]));
  expect(campaignViews.map((view) => view.campaign.id)).toHaveLength(8);
});
