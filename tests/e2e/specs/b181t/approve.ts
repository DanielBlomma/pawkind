import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { readDemo } from "../demoStore";
import { lunaItem, updateItem } from "./moderator";

/** The demo moderator approves Luna with its type of help, then the update. The demo store keeps both decisions. */
export async function approveSent(page: Page, locale: Loc, update: string) {
  const t = texts[locale].Moderation;
  await lunaItem(page).getByLabel(t.cause).selectOption("medical");
  await lunaItem(page).getByRole("button", { name: t.approve }).click();
  await expect(lunaItem(page)).toHaveCount(0);
  await updateItem(page, update).getByRole("button", { name: t.approve }).click();
  await expect(updateItem(page, update)).toHaveCount(0);
  const { campaigns, updates } = await readDemo(page);
  expect([campaigns[0], updates[0]]).toMatchObject([{ status: "published", cause: "medical" }, { status: "published" }]);
}
