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

/** The editor is ready, and shows the live preview (B-179). */
export async function preview(page: Page, t: Texts) {
  await expect(page.getByRole("main").getByLabel(t.DraftEditor.parts.title)).toBeEnabled();
  await expect(page.getByRole("main").getByRole("article")).toBeVisible();
}
