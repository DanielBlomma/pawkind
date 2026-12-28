import { screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";
import { renderIn } from "../helpers/renderIn";
import { apiCards, member, rows } from "./list";
import { page, props, resetReview } from "./reviewPage";

resetReview();

test("the review ignores ids that are not open, and Change keeps the valid choice", async () => {
  stubFetch(200, apiCards);
  renderIn("en", await page.default(props(`nope,${member.id},lucky-rescue,full-1a2b3c4d,milo-vaccines`)));
  expect(rows()).toEqual(["Vaccines for Milo – Paws Haven KL", "RM 50", "Help Kiki see – Happy Tails", "RM 50", "Total", "RM 100"]);
  const change = screen.getByRole("link", { name: "Change the sponsorship" });
  expect(change.getAttribute("href")).toBe(`/en/sponsors?campaigns=milo-vaccines,${member.id}&amount=100`);
});

test.each([["nope,full-1a2b3c4d", "100"], ["", "100"], [member.id, "99"]])("the choice %j of RM %s goes to /sponsors", async (ids, amount) => {
  stubFetch(200, apiCards);
  await expect(page.default(props(ids, amount))).rejects.toMatchObject({ digest: expect.stringContaining(";/en/sponsors;") });
});
