import { expect, test } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";
import { renderIn } from "../helpers/renderIn";
import { apiCards, member, rows } from "./list";
import { page, props, resetReview } from "./reviewPage";

resetReview();
const key = "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b";

// The key is from an earlier Confirm. The API gives 409 when the same key has other campaigns.
test("a retry keeps a campaign that reached its target after the first Confirm", async () => {
  stubFetch(200, apiCards);
  renderIn("en", await page.default(props(`${member.id},full-1a2b3c4d`, "100", key)));
  expect(rows()).toEqual(["Help Kiki see – Happy Tails", "RM 50", "Help Kiki see – Happy Tails", "RM 50", "Total", "RM 100"]);
});

test("a retry with a campaign that is not public goes to /sponsors", async () => {
  stubFetch(200, apiCards);
  await expect(page.default(props(`${member.id},nope`, "100", key))).rejects.toMatchObject({
    digest: expect.stringContaining(";/en/sponsors;"),
  });
});
