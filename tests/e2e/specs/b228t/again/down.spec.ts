import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test } from "../api";
import { errorOf, seeError } from "../pages/visits";
import { seeTexts } from "../seen";
import { picture, views } from "../visit";

// B-228: after a fault in the check of the proxy, Try again of the page reads the API again and shows the data.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

for (const { locale, viewport } of [views[0], views[3]]) {
  for (const [name, path, title] of [
    ["campaign", "campaigns/milo-vaccines", milo[locale]],
    ["shelter", "shelter/paws-haven-kl", "Paws Haven KL"],
  ]) {
    test(`/${locale}/${path} at ${viewport.width}: Try again shows the page when the API works again`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      const api = await startApi(() => "fail");
      await page.goto(`/${locale}/${path}`, { waitUntil: "networkidle" });
      await seeError(page, name, locale);
      api.rule = () => "ok";
      await errorOf(page, name, locale)[1].click();
      await seeTexts(page.getByRole("main").getByRole("heading", { level: 1 }), [title]);
      await picture(page, `again-${name}`);
    });

    test(`/${locale}/${path} at ${viewport.width}: the mark of the proxy from a browser does not count`, async ({ page, startApi }) => {
      await page.setViewportSize(viewport);
      await startApi(() => "ok");
      await page.setExtraHTTPHeaders({ "x-pawkind-api-down": "1" });
      await page.goto(`/${locale}/${path}`);
      await seeTexts(page.getByRole("main").getByRole("heading", { level: 1 }), [title]);
    });
  }
}
