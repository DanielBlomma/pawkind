import { expect, type Page } from "@playwright/test";

import type { SceneClock } from "./clock";
import { opensAt } from "./opens";
import { push, show, type } from "./viewer";

/** Scene 7: a sponsor splits RM 500 over two campaigns. */
export async function sponsor(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const select = (name: string) => main.getByRole("button", { name: `Select ${name}` });
  await opensAt(page, clock, "7.1", main.getByRole("heading", { name: "Recommended for you" }));
  await clock.step("7.2", "A company sponsor", async () => {
    await push(page, select("Vaccines for Milo"));
    await push(page, select("Sterilisation for Max"));
  }, ...["Vaccines for Milo", "Sterilisation for Max"].map((name) => main.getByRole("button", { name, pressed: true })));
  await clock.step("7.4", "PawKind splits", async () => {
    await type(page, main.getByLabel("Amount in RM"), "500");
    await clock.picture("7.3");
    await push(page, main.getByRole("button", { name: "Continue to check" }));
    await expect(main.getByRole("heading", { name: "Check your sponsorship" })).toBeVisible();
    await show(main.getByRole("heading", { name: "Where the money goes" }));
  }, main.getByText(/^RM\s250(\.00)?$/).first(), main.getByText(/^RM\s250(\.00)?$/).nth(1));
}

/** Scene 8: the card for the sponsors on the Discover page. */
export async function cost(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  await opensAt(page, clock, "8.1", main.getByRole("heading", { name: "Fund whole chapters, not just scenes." }));
  await clock.step("8.1", "Our demo's cost estimate", async () => {}, main.getByRole("link", { name: "Become a sponsor" }));
}
