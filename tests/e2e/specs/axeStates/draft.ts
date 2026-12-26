import { expect } from "@playwright/test";

import type { State } from "./state";
import { blockStorage } from "./steps";

const path = "/shelters/drafts/draft-page-test";

/** The draft editor of the demo shelter: an error and a refused send. */
export const draftStates: State[] = [
  {
    name: "the draft with an empty title",
    path,
    act: async (page, t) => {
      await page.getByRole("main").getByLabel(t.DraftEditor.parts.title, { exact: true }).fill("");
      await page.getByRole("button", { name: t.DraftEditor.send }).click();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(t.DraftEditor.errors.required.title);
    },
  },
  {
    name: "the draft when the browser refuses the send",
    path,
    act: async (page, t) => {
      await blockStorage(page);
      await page.getByRole("button", { name: t.DraftEditor.send }).click();
      await expect(page.getByText(t.DraftEditor.sendError)).toBeVisible();
    },
  },
];
