import { expect, type Page } from "@playwright/test";

import type { State, Texts } from "./state";
import { blockStorage } from "./steps";

const path = "/campaigns/milo-vaccines/update";
const text = "Milo had his first vaccine today.";

async function preview(page: Page, t: Texts) {
  await page.getByRole("main").getByLabel(t.Update.textLabel).fill(text);
  await page.getByRole("button", { name: t.Update.preview }).click();
  await expect(page.locator("main h1")).toHaveText(t.Update.previewTitle);
}

/** The update form of the demo shelter: the error, the preview, a refused publish and the published update. */
export const updateStates: State[] = [
  {
    name: "the update with no text",
    path,
    act: async (page, t) => {
      await page.getByRole("button", { name: t.Update.preview }).click();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(t.Update.textRequired);
    },
  },
  {
    name: "the preview of the update when the browser refuses the publish",
    path,
    act: async (page, t) => {
      await preview(page, t);
      await blockStorage(page);
      await page.getByRole("button", { name: t.Update.publish }).click();
      await expect(page.getByText(t.Update.publishError)).toBeVisible();
    },
  },
  {
    name: "the campaign page after the publish of an update",
    path,
    act: async (page, t) => {
      await preview(page, t);
      await page.getByRole("button", { name: t.Update.publish }).click();
      await expect(page).toHaveURL(/\/campaigns\/milo-vaccines#updates$/);
      await expect(page.getByText(text)).toBeVisible();
    },
  },
];
