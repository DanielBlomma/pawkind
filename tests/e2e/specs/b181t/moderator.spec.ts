import { expect } from "@playwright/test";

import { names } from "../b118t/demo";
import { locales, texts } from "../b19/login";
import { luna } from "../b13t";
import { firstUpdate, milo } from "../b14u";
import { test } from "../consoleErrors";
import { approveSent } from "./approve";
import { expectOtherQueue, lunaItem, openQueue, updateItem } from "./moderator";
import { proveDashboard } from "./prove";
import { expectNoDemoData, recordRequests } from "./requests";
import { sendCampaign, sendUpdate } from "./send";

const update = "Milo sleeps well now.";

/** B-181 T2: the demo moderator sees and approves the sent campaign and update (criteria 1, 3, 5 and 7). */
for (const locale of locales) {
  test(`b181t ${locale}: the demo moderator approves the sent campaign and update`, async ({ page, browser, baseURL }) => {
    const t = texts[locale].Moderation;
    const sent = recordRequests(page);
    await sendCampaign(page, locale);
    await sendUpdate(page, locale, update);
    await openQueue(page, locale);
    const [campaign, news] = [lunaItem(page), updateItem(page, update)];
    const headings = page.locator("main li.moderation-item h3");
    await expect(headings).toHaveText([/Luna/, t.updateName.replace("{campaign}", milo.name[locale]), ...names(locale)]);
    await expectOtherQueue(browser, baseURL, locale);

    await campaign.getByRole("button", { name: t.approve }).click();
    await proveDashboard(page, locale, "k1", [campaign.getByText(t.errors.cause), campaign.getByText(/vet\.pdf/), news.getByText(update)]);
    await approveSent(page, locale, update);
    await expect(headings).toHaveText(names(locale));

    await page.goto(`/${locale}${milo.update.replace("/update", "")}#updates`);
    await proveDashboard(page, locale, "k3", [firstUpdate(page).getByText(update)]);
    expectNoDemoData(sent, new URL(baseURL!).origin, [luna.name, luna.care, update]);
  });
}
