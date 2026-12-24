import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { downPort } from "../b20t/down";
import { approvedShelter, saveInApi } from "../b22/steps";
import { forward, stop } from "../b32t/forward";
import { shot } from "./shot";
import { sendButton } from "../b22/send";

// B-123 K3 error case: API_URL of the web app is the closed port B20_API_DOWN_PORT. A forwarder sends the requests
// to the API until the preview; then the API does not answer at "Send to the moderator". Use --workers=1.
test.skip(!downPort, "Only for the API down run (B20_API_DOWN_PORT).");
test.describe.configure({ mode: "serial" });

for (const locale of locales) {
  test(`${locale}: Send to the moderator shows an error, not In review, when the API does not answer`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    let server = await forward();
    try {
      await approvedShelter(page, locale);
      await saveInApi(page, locale);
      await main.getByRole("button", { name: t.DraftEditor.preview }).click();
      await expect(await sendButton(page, locale)).toBeEnabled();
    } finally {
      stop(server);
    }
    const url = page.url();
    await main.getByRole("button", { name: t.DraftEditor.send }).click();
    await expect(main.getByRole("alert").filter({ hasText: t.OwnCampaign.unavailable })).toBeVisible();
    await expect(page).toHaveURL(url);
    await expect(main.getByText(t.Shelter.status.inReview)).toHaveCount(0);
    await shot(page, main.getByRole("alert"), "k3", locale, "down");
    server = await forward();
    try {
      await page.goto(`/${locale}/shelters`);
      await expect(main.getByRole("listitem")).toContainText(t.Shelter.status.draft);
      await expect(main.getByText(t.Shelter.status.inReview)).toHaveCount(0);
    } finally {
      stop(server);
    }
  });
}
