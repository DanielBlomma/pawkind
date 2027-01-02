import type { Page } from "@playwright/test";

import { pdfBytes } from "../pdfFile";
import type { SceneClock } from "./clock";
import { push, show, type } from "./viewer";

const photo = new URL("../../../../apps/web/public/photos/shelters/selangor-stray-care.jpg", import.meta.url).pathname;
const pdf = { name: "demo-evidence.pdf", mimeType: "application/pdf", buffer: pdfBytes("Demo evidence") };

/** Scene 3: the demo shelter makes the campaign of Kopi. */
export async function shelter(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const next = main.getByRole("button", { name: "Continue", exact: true });
  await clock.step("Now we are a shelter", () => page.goto(clock.scene.page), main.getByRole("link", { name: "New campaign" }));
  await clock.step("We add a photo", async () => {
    await push(page, main.getByRole("link", { name: "New campaign" }));
    await main.getByLabel("Photo of the animal").setInputFiles(photo);
  }, main.getByRole("img").first());
  await clock.step("the facts, a target", async () => {
    await push(page, next);
    await type(page, main.getByLabel("Name of the animal"), "Kopi");
    await push(page, main.getByLabel("Cat", { exact: true }));
    await type(page, main.getByLabel("Care need"), "Dental care");
    await type(page, main.getByLabel("Funding target in RM"), "600");
    await main.getByLabel("Evidence of the need").setInputFiles(pdf);
  }, main.getByText(pdf.name));
  await clock.step("PawKind puts", () => push(page, next), main.getByRole("heading", { name: "Edit the campaign text" }));
  await clock.step("and we send it", async () => {
    await push(page, main.getByRole("button", { name: "Send to the moderator" }));
    await show(main.getByRole("heading", { name: "Your campaigns" }));
  }, main.getByText("Waiting for review").first());
}
