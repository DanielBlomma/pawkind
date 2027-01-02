import type { Page } from "@playwright/test";

import { pdfBytes } from "../pdfFile";
import type { SceneClock } from "./clock";
import { push, show, type } from "./viewer";

const photo = new URL("../../../../apps/web/public/photos/shelters/selangor-stray-care.jpg", import.meta.url).pathname;
const pdf = { name: "demo-evidence.pdf", mimeType: "application/pdf", buffer: pdfBytes("Demo evidence") };

/** Scene 3: the demo shelter makes the campaign of Kopi. */
export async function shelter(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const field = (name: string) => main.getByLabel(name, { exact: true });
  const next = main.getByRole("button", { name: "Continue", exact: true });
  await clock.step("3.1", "Now we are a shelter", () => page.goto(clock.scene.page), main.getByRole("link", { name: "New campaign" }));
  await clock.step("3.2", "We add a photo", async () => {
    await push(page, main.getByRole("link", { name: "New campaign" }));
    await main.getByLabel("Photo of the animal").setInputFiles(photo);
  }, main.getByRole("img").first());
  await clock.step("3.4", "the facts, a target", async () => {
    await push(page, next);
    await type(page, main.getByLabel("Name of the animal"), "Kopi");
    await push(page, field("Cat"));
    await clock.picture("3.3a");
    await type(page, main.getByLabel("Care need"), "Dental care");
    await type(page, main.getByLabel("Funding target in RM"), "600");
    await clock.picture("3.3b");
    await main.getByLabel("Evidence of the need").setInputFiles(pdf);
  }, main.getByText(pdf.name));
  await clock.step("3.5", "PawKind puts", () => push(page, next), main.getByRole("heading", { name: "Edit the campaign text" }));
  await clock.step("3.6", "and we send it", async () => {
    await push(page, main.getByRole("button", { name: "Send to the moderator" }));
    await show(main.getByRole("heading", { name: "Your campaigns" }));
  }, main.getByText("Waiting for review").first());
}
