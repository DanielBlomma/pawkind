import { expect, test } from "vitest";

import { toView, webImage } from "../../lib/apiCampaignView";

test("a photo of the API goes through the forward route of the web, and a seed image stays", () => {
  expect(webImage("/campaigns/kiki-1a/photos/9f")).toBe("/api/campaigns/kiki-1a/photos/9f");
  expect(webImage("/demo/dog.svg")).toBe("/demo/dog.svg");
  const animal = { name: "Kiki", species: "cat" as const, image: "/campaigns/kiki-1a/photos/9f" };
  const shelter = { id: "s", name: "S", location: "perak" };
  expect(toView({ id: "kiki-1a", animal, shelter } as never).animal.image).toBe("/api/campaigns/kiki-1a/photos/9f");
});
