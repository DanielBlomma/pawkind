import { expect, type Page } from "@playwright/test";

import { row } from "../../donate/journey/steps";
import { pay, typeAmount } from "../pay";
import { test } from "../published";
import { expectDonatePage, heading, pushDonate } from "../steps";

// B-194: a title of many words and one word of 80 letters, on a phone.
const words = `Luna needs help ${"Pembedahan".repeat(8)} and more help from all her friends in Sabah`;
test.use({ words, viewport: { width: 390, height: 844 } });

/** The page has no scroll to the side, and no text of the page goes out of the screen or is cut. */
async function expectFits(page: Page) {
  const wide = () => {
    const parts = [...document.querySelectorAll("main, main *")];
    const cut = (e: Element) => getComputedStyle(e).overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1;
    const bad = parts.filter((e) => e.getBoundingClientRect().right > innerWidth + 1 || cut(e));
    return [document.documentElement.scrollWidth, ...bad.map((e) => e.outerHTML.slice(0, 80))];
  };
  expect(await page.evaluate(wide)).toEqual([390]);
}

test("at 390 px a long title fits on each step", async ({ page, shown }) => {
  const { id, title } = shown.en;
  await page.goto(`/en/campaigns/${id}`);
  await pushDonate(page, "en", "Luna");
  await expectDonatePage(page, "en", shown.en);
  await expectFits(page);
  await typeAmount(page, "en", "10,000");
  await expect(row(page, "Campaign")).toHaveText(title);
  await expectFits(page);
  await pay(page, "en", id);
  await expect(row(page, "Campaign")).toHaveText(title);
  await expectFits(page);
  await page.goto(`/en/campaigns/${id}/sponsor`);
  await expect(heading(page)).toHaveText("Sponsor Luna");
  await expectFits(page);
});
