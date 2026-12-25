import { expect, test, type Page } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { proof } from "./b12t-proof";
import { openDraft } from "./b13t";
import { readDemo } from "./demoStore";

const stored = async (page: Page) => (await readDemo(page)).campaigns;

// K3: only "Send to the moderator" sends. A preview, a reload or Back sends nothing (B-181).
for (const locale of locales) {
  test(`${locale}: K3 no send before the shelter sends`, async ({ page }) => {
    const [t, main] = [texts[locale].DraftEditor, page.getByRole("main")];
    const done = noConsoleErrors(page);
    await openDraft(page, locale);
    await expect(main.getByRole("button", { name: t.send })).toHaveCount(0);
    await main.getByRole("button", { name: t.preview }).click();
    await expect(main.getByRole("button", { name: t.send })).toBeVisible();
    await proof(page, locale === "en" ? "k3" : "k3-ms");
    await page.reload();
    await expect(main.locator("h1")).toHaveText(t.editTitle);
    await main.getByRole("button", { name: t.preview }).click();
    await main.getByRole("button", { name: t.backToEdit }).click();
    await main.getByRole("link", { name: t.backToDashboard }).click();
    const card = main.getByRole("listitem").filter({ hasText: "Luna" });
    await expect(card).toContainText(texts[locale].Shelter.status.draft);
    expect((await stored(page)).map((c) => [c.status, c.parts])).toEqual([["draft", undefined]]);
    await card.getByRole("link", { name: t.editLink }).click();
    await main.getByRole("button", { name: t.preview }).click();
    await main.getByRole("button", { name: t.send }).dblclick();
    await expect(card).toContainText(texts[locale].Shelter.status.waiting);
    expect((await stored(page)).map((c) => c.status)).toEqual(["waiting"]);
    await expect(main.getByRole("link", { name: t.editLink })).toHaveCount(0);
    done();
  });
}
