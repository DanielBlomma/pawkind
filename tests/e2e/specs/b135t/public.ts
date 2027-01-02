import type { Page } from "@playwright/test";

import type { SceneClock } from "./clock";
import { opensAt } from "./opens";
import { push, show } from "./viewer";

/** Scene 6: the help page. The video adds the caption. */
export async function model(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  await clock.step("Our modeling", () => page.goto(clock.scene.page), main.getByRole("heading", { name: "Help", level: 1 }));
  const text = main.getByText(/^A computer model predicts which cats and dogs will probably wait a long time for a home\./);
  await clock.step("for this label", () => show(main.getByRole("heading", { name: "Labels on campaigns" })), main.getByRole("heading", { name: "Needs extra help" }), text);
}

/** Scene 9: the report form of Milo. Nobody sends it. */
export async function safety(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const report = main.getByText("Report this campaign", { exact: true }).first();
  await opensAt(page, clock, report);
  await clock.step("For safety", async () => {}, report);
  await clock.step("each person can report", () => push(page, report), main.getByText("Duplicate campaign", { exact: true }));
  await clock.step("The possible impact", () => show(main.getByRole("heading", { level: 1 })), main.getByRole("img", { name: "A demo drawing of a cat, not a photo of Milo" }));
}
