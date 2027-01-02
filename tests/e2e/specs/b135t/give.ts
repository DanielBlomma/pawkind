import type { Page } from "@playwright/test";

import { receiptRef } from "../donate/steps";
import type { SceneClock } from "./clock";
import { seen } from "./seen";
import { push, show } from "./viewer";

/** Scene 2, steps 3 to 8: from "Donate to Milo" to "Follow this animal". It gives the receipt reference. */
export async function give(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  const fifty = main.getByText("RM 50", { exact: true });
  const review = [main.getByText(/^RM\s50/).first(), main.getByText("Vaccines for Milo").first(), main.getByText("Paws Haven KL").first()];
  await clock.step("2.3", "so a donor needs no account", () => push(page, main.getByRole("link", { name: "Donate to Milo" })), fifty, main.getByText(/You do not need an account/));
  await clock.step("2.4", "We select fifty ringgit", () => push(page, fifty), main.getByRole("radio", { name: "RM 50", checked: true }));
  await clock.step("2.5", "and check the amount", async () => {
    await push(page, button("Continue to check"));
    await seen(main.getByRole("heading", { name: "Check your donation" }));
    await show(main.getByText("Amount", { exact: true }).first());
  }, ...review);
  await clock.step("2.6", "We push the button", () => show(main.getByText(/do not scan/i).first()), button("I have paid (simulated)"));
  await clock.step("2.7", "No real money moves", () => push(page, button("I have paid (simulated)")), main.getByText("Simulated payment – no real money moves"));
  const reference = await receiptRef(page);
  await clock.step("2.8", "We follow Milo", () => push(page, button("Follow this animal")), main.getByRole("button", { name: "Following this animal", pressed: true }));
  return reference;
}
