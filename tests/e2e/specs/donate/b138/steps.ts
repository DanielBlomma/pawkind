import { expect, type Page } from "@playwright/test";

import type { Texts } from "../../axeStates/state";
import { logInAs } from "../../axeStates/users";
import type { Account } from "../../b19/accounts";
import { openPath } from "./shelters";

/** Each test logs in with the member of a test shelter that the setup made. */
export const memberOf = (account: () => Account) => (page: Page) =>
  logInAs(page.request, account(), "shelter_member");

/** Opens the own campaign: the editor of a draft, or the status page of a campaign that the shelter sent. */
export const openOwn = (page: Page, id: string) => openPath(page, `/shelters/drafts/${id}?dashboard=own`);

/** Preview in the editor. */
export async function preview(page: Page, t: Texts) {
  await page.getByRole("main").getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(page.locator("main h1")).toHaveText(t.DraftEditor.previewTitle);
}
