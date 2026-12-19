import { expect } from "@playwright/test";

import { texts } from "../b12t";
import { draftId, publishedId, saveNewCampaigns } from "../b13-seed";
import { test } from "../consoleErrors";
import { locales, pages, saveReceipt } from "../pages";
import { eachTheme, watchRequests } from "./requests";

/** B-51 criterion 7: no page loads a font, a script or an image from an external server. */
const notFound = "/campaigns/no-such-campaign";
const draft = `/shelters/drafts/${draftId}`;
const paths = [...pages, draft, `/shelters/drafts/${publishedId}`];

for (const locale of locales) {
  for (const path of paths) {
    test.describe(() => {
      test.use({ document404: path === notFound });

      test(`/${locale}${path} loads nothing from another host, in each theme`, async ({ page, baseURL }) => {
        const { external, pending } = watchRequests(page, new URL(baseURL ?? "").origin);
        await saveReceipt(page);
        await saveNewCampaigns(page);
        await page.goto(`/${locale}${path}`);
        await expect(page.locator("main h1")).toBeVisible();
        await eachTheme(page, pending);
        if (path === draft) {
          await page.getByRole("button", { name: texts[locale].DraftEditor.preview }).click();
          await expect(page.locator("main h1")).toHaveText(texts[locale].DraftEditor.previewTitle);
          await eachTheme(page, pending);
        }
        expect(external).toEqual([]);
      });
    });
  }
}
