import { expect } from "@playwright/test";

import { openDraft } from "../b13t";
import { test } from "../consoleErrors";
import { cardOf, texts } from "./kit";

// A campaign that the demo shelter publishes in the browser tab is not in the API: it has no Share kit.
test("k5 demo tab: a campaign published in the browser tab has no Share kit", async ({ page }) => {
  const t = texts.en;
  const main = page.getByRole("main");
  await openDraft(page, "en");
  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await main.getByRole("button", { name: t.DraftEditor.approve }).click();
  const card = main.getByRole("listitem").filter({ hasText: "Luna" });
  await expect(card).toContainText(t.Shelter.status.published);
  await expect(card.locator("details")).toHaveCount(0);
  await expect(card.getByText(t.ShareKit.title)).toHaveCount(0);
  await expect(cardOf(page, "card-milo-vaccines").locator("details.share-kit")).toHaveCount(1);
});
