import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { downPort } from "../../b20t/down";
import { messages } from "../../campaignText";
import { test } from "../api";
import { expectOneLimit } from "../tabs";
import { picture, timedVisit, views } from "../visit";

// B-228: the other pages that read the API in the proxy and in the page. The two reads have one limit together.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

const id = "a-campaign-that-is-no-demo";
const steps = ["", "/donate", "/donate/review?amount=20", "/sponsor"].map((step) => `campaigns/${id}${step}`);

for (const { locale, viewport } of views.slice(0, 2)) {
  const t = messages(locale);
  const error = async (page: Page, path: string) => {
    const text = path.startsWith("shelter/") ? t.Browse.loadError : t.Campaign.loadErrorTitle;
    await expectSeen(page.getByRole("main").getByText(text, { exact: true }));
    await picture(page, `error-${path.replace(/\W+/g, "-")}`);
  };
  const paths = [...steps, "shelter/paws-haven-kl"];
  const visits = paths.map((path) => ({ path: `/${locale}/${path}`, viewport, check: (page: Page) => error(page, path) }));

  test(`the API never answers at ${viewport.width}: each page shows its error after one limit`, async ({ browser, startApi }) => {
    test.setTimeout(120_000);
    await startApi(() => "silent");
    await expectOneLimit(browser, visits, true);
  });

  for (const fault of ["refused", "503"]) {
    test(`${fault} at ${viewport.width}: each page shows its error at once`, async ({ page, startApi }) => {
      if (fault === "503") await startApi(() => "fail");
      await page.setViewportSize(viewport);
      for (const { path, check } of visits) {
        expect(await timedVisit(page, path), path).toBeLessThan(3000);
        await check(page);
      }
    });
  }
}
