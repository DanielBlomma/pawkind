import type { Page } from "@playwright/test";

import type { SceneClock } from "./clock";
import { push, show } from "./viewer";

/** Scene 4: the demo moderator approves the campaign of scene 3, in the same tab. */
export async function moderator(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const kopi = main.getByRole("heading", { name: "Help Kopi: Dental care" });
  await clock.step("The moderator reads", () => page.goto(clock.scene.page), kopi);
  await clock.step("and the evidence record", () => show(main.getByText("The file is not available.").first()), main.getByText("The file is not available.").first());
  await clock.step("and approves", async () => {
    await main.getByLabel("Type of help").first().selectOption({ label: "Medical care" });
    await push(page, main.getByRole("button", { name: "Approve" }).first());
  }, main.getByText("You approved the campaign Help Kopi: Dental care."));
  await clock.step("Our bot model", () => show(main.getByRole("heading", { name: "Possible automated sessions" })), main.getByText("Session demo-7f3a"));
}
