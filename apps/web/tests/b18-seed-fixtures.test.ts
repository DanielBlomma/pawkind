// @vitest-environment node
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

import { animals, campaigns, shelters } from "../lib/campaigns";
import { dashboardCampaigns, demoShelterId } from "../lib/shelterDashboard";

// B-18 K2: the seed data of the API is the same demo data as the web prototype.
const file = new URL("../../../services/api/app/seed/demo_fixtures.json", import.meta.url);
const seed = JSON.parse(readFileSync(file, "utf-8"));
const bySlug = (a: { slug: string }, b: { slug: string }) => a.slug.localeCompare(b.slug);

test("the seed has the shelters and the animals of the web fixtures", () => {
  expect(seed.shelters).toEqual(shelters.map((s) => ({ slug: s.id, name: s.name, location: s.location })));
  expect(seed.animals).toEqual(
    animals.map((a) => ({ key: a.id, shelter: a.shelterId, name: a.name, species: a.species, image: a.image })),
  );
});

test("the seed has each campaign of the web fixtures with its texts, status, target and demo donations", () => {
  const published = campaigns.map((c) => ({
    slug: c.id,
    shelter: c.shelterId,
    animal: c.animalId,
    status: "published",
    cause: c.cause,
    name: c.name,
    purpose: c.purpose,
    verification: c.verification,
    story: c.story,
    target: c.target,
    donations: c.donations,
    updates: c.updates,
  }));
  const unpublished = dashboardCampaigns
    .filter((c) => c.status !== "published")
    .map((c) => ({
      slug: c.id,
      shelter: demoShelterId,
      animal: c.animal.id,
      status: c.status === "inReview" ? "in_review" : c.status,
      name: c.name,
    }));

  expect([...seed.campaigns].sort(bySlug)).toEqual([...published, ...unpublished].sort(bySlug));
  expect(unpublished.map((c) => c.status).sort()).toEqual(["draft", "in_review"]);
});
