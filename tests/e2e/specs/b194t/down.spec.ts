import { expect } from "@playwright/test";

import { locales, texts } from "../b19/login";
import { test } from "../b194/member";
import { downPort } from "../b20t/down";
import { startGate } from "../donate/b21t/gate";
import { expectDonatePage, heading, main, pushDonate } from "./steps";

// The donor is on the campaign page when the API stops, and then pushes Donate. The run is down.config.ts.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
for (const locale of locales) {
  const t = texts[locale].Campaign;
  test(`/${locale}: Donate after the API stops: a member campaign shows the load error, and Try again opens the step`, async ({ page, member }) => {
    const { id, title, animal } = locale === "ms" ? member.translated : member.campaign;
    let gate = await startGate();
    try {
      await page.goto(`/${locale}/campaigns/${id}`);
      await gate.stop();
      await pushDonate(page, locale, animal.name);
      await expect(heading(page)).toHaveText(t.loadErrorTitle);
      await expect(page).toHaveURL(`/${locale}/campaigns/${id}/donate`);
      gate = await startGate();
      await main(page).getByRole("link", { name: t.tryAgain }).click();
      await expectDonatePage(page, locale, { id, title, animal: animal.name, shelter: member.shelter });
    } finally {
      await gate.stop().catch(() => {});
    }
  });

  test(`/${locale}: Donate after the API stops: milo-vaccines keeps its donate page`, async ({ page }) => {
    const gate = await startGate();
    await page.goto(`/${locale}/campaigns/milo-vaccines`).finally(gate.stop);
    await pushDonate(page, locale, "Milo");
    const title = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" }[locale];
    await expectDonatePage(page, locale, { id: "milo-vaccines", title, animal: "Milo", shelter: "Paws Haven KL" });
  });
}
