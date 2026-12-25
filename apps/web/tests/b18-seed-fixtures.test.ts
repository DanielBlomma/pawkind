// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

import { animals, shelters } from "../lib/campaigns";

// B-18 K2: the seed data of the API is the same demo data as the web prototype.
const file = new URL("../../../services/api/app/seed/demo_fixtures.json", import.meta.url);
const seed = JSON.parse(readFileSync(file, "utf-8"));

test("the seed has the shelters and the animals of the web fixtures", () => {
  // The seed also has the page of each shelter (B-75): the about text, the photo and the team.
  const listed = seed.shelters.map((s: Record<string, string>) => ({ slug: s.slug, name: s.name, location: s.location }));
  expect(listed).toEqual(shelters.map((s) => ({ slug: s.id, name: s.name, location: s.location })));
  expect(seed.animals).toEqual(
    animals.map((a) => ({ key: a.id, shelter: a.shelterId, name: a.name, species: a.species, image: a.image })),
  );
});
