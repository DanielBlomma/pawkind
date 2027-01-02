import { expect, type Page } from "@playwright/test";

import { sql } from "../b28/db";
import type { SceneClock } from "./clock";
import { give } from "./give";
import { push, show } from "./viewer";

/** Scene 2: a donation of RM 50 to Milo, from the campaign to the receipt and back. Then it removes the donation. */
export async function donor(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const title = (name: string) => main.getByRole("heading", { name, exact: true });
  const raised = main.locator("dt:text-is('Raised') + dd");
  const amount = async () => Number((await raised.innerText()).replace(/[^\d.]/g, ""));

  await clock.step("2.1", "Milo is an invented cat", () => page.goto(clock.scene.page), title("Vaccines for Milo"), main.getByText("Verified need", { exact: true }), main.getByText("Demo", { exact: true }));
  await clock.step("2.2", "His campaign tells", () => show(title("What the money pays for")), title("Who verified the need"), raised);
  expect(await amount(), "the seed amount").toBe(120);
  const reference = await give(page, clock);
  await clock.step("2.9", "The raised amount is now", async () => {
    await push(page, main.getByRole("link", { name: "Back to the campaign" }));
    await show(title("What the money pays for"));
  }, raised);
  expect(await amount()).toBe(170);
  sql("DELETE FROM donation_simulations WHERE id = CAST(:reference AS uuid)", { reference });
}
