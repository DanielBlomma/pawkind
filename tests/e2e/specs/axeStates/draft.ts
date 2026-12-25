import { expect } from "@playwright/test";

import type { State } from "./state";
import { blockStorage } from "./steps";

const path = "/shelters/drafts/draft-page-test";

/** The draft editor of the demo shelter: an error, the preview and a refused publish. */
export const draftStates: State[] = [
  {
    name: "the draft with an empty title",
    path,
    act: async (page, t) => {
      await page.getByRole("main").getByLabel(t.DraftEditor.parts.title, { exact: true }).fill("");
      await page.getByRole("button", { name: t.DraftEditor.preview }).click();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(t.DraftEditor.errors.required.title);
    },
  },
  {
    name: "the preview of the draft when the browser refuses the publish",
    path,
    act: async (page, t) => {
      await page.getByRole("button", { name: t.DraftEditor.preview }).click();
      await expect(page.locator("main h1")).toHaveText(t.DraftEditor.previewTitle);
      await blockStorage(page);
      await page.getByRole("button", { name: t.DraftEditor.approve }).click();
      await expect(page.getByText(t.DraftEditor.publishError)).toBeVisible();
    },
  },
];
