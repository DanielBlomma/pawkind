import { expect, type Page } from "@playwright/test";

import type { SceneClock } from "./clock";
import { push, show } from "./viewer";

/** Scene 5: high contrast, larger text and Bahasa Melayu. */
export async function settings(page: Page, clock: SceneClock) {
  const main = page.getByRole("main");
  const html = page.locator("html");
  const size = () => html.evaluate((element) => getComputedStyle(element).fontSize);
  const contrast = main.getByLabel("High contrast");
  const larger = main.getByLabel("Larger text");
  await clock.step("5.1", "Each person can change", () => page.goto(clock.scene.page), main.getByRole("heading", { name: "Accessibility settings", level: 1 }));
  const before = await size();
  await clock.step("5.2", "We use the keyboard", async () => { await contrast.focus(); await page.keyboard.press("Space"); }, contrast);
  await expect(contrast).toBeChecked();
  await clock.step("5.3", "and larger text", async () => { await page.keyboard.press("Tab"); await page.keyboard.press("Space"); }, larger);
  await expect(larger).toBeChecked();
  await clock.step("5.4", "The change applies at once", () => push(page, page.getByRole("banner").getByRole("link", { name: "Discover" })), main.getByRole("heading", { level: 1 }));
  expect(await size()).not.toBe(before);
  await clock.step("5.5", "The app has two languages", () => push(page, page.getByRole("banner").getByRole("link", { name: /Bahasa Melayu/ })), main.getByRole("heading", { level: 1 }));
  await expect(page).toHaveURL(/\/ms$/);
  expect(await size()).not.toBe(before);
  await clock.step("5.6", "One click", () => show(main.getByRole("heading", { name: "Cari haiwan untuk dibantu" })), main.getByRole("heading", { name: "Cari haiwan untuk dibantu" }));
}
