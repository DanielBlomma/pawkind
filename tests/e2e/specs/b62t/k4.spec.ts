import { expect, test } from "@playwright/test";

import { call, member, signUp } from "./api";

const noAccess = [403, JSON.stringify({ detail: "No access to this shelter" })];
const others = { "selangor-stray-care": "bella-leg-surgery", "johor-furry-friends": "lucky-rescue",
  "island-animal-rescue": "coco-food", "paws-haven-kl": "milo-vaccines" };

/** B-62 K4, in the running API: a new shelter and another shelter cannot read or change the data of each other. */
test("a new shelter cannot read or change the data of another shelter, and the reverse", async ({ request }) => {
  const shelter = await signUp(request);
  const donations = (id: string, campaign: string) => `/shelters/${id}/campaigns/${campaign}/donations`;
  for (const [id, campaign] of Object.entries(others)) {
    expect(await call(request, "POST", `/shelters/${id}/publish`, shelter.headers)).toEqual(noAccess);
    // Everyone can read the demo shelter (docs/authz.md); the other shelters are closed.
    if (id !== "paws-haven-kl") expect(await call(request, "GET", donations(id, campaign), shelter.headers)).toEqual(noAccess);
  }
  const second = await signUp(request);
  for (const headers of [await member(request, "selangor-stray-care"), second.headers]) {
    expect(await call(request, "POST", `/shelters/${shelter.id}/publish`, headers)).toEqual(noAccess);
    expect(await call(request, "GET", donations(shelter.id, "bella-leg-surgery"), headers)).toEqual(noAccess);
  }
  // The own shelter: its scope opens, and it has no campaign of another shelter.
  const own = await call(request, "GET", donations(shelter.id, "bella-leg-surgery"), shelter.headers);
  expect(own).toEqual([404, JSON.stringify({ detail: "Campaign not found" })]);
});
