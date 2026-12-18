import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

import { pdf } from "./b12-new-helpers";
import type { NewCampaign } from "./b12-new-page";

/** At 320 CSS px: no horizontal scroll, targets are 44×44 or more, and axe finds no serious issue. */
export async function check320(page: Page, main: Locator) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const targets = main.locator("button, a, input, .pk-choice");
  for (const target of await targets.all()) {
    if ((await target.getAttribute("type")) === "radio") continue; // The label row (.pk-choice) is the target.
    const box = (await target.boundingBox())!;
    expect(box.height, await target.evaluate((element) => element.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  }
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((violation) => ["critical", "serious"].includes(violation.impact ?? ""))).toEqual([]);
}

/** The valid facts of step 2, with the highest target. */
export async function fillFacts({ main, t }: NewCampaign) {
  await main.getByLabel(t.animalNameLabel).fill("Bobby");
  await main.getByLabel(t.species.other).check();
  await main.getByLabel(t.careNeedLabel).fill("Food and a warm bed for the cold season");
  await main.getByLabel(t.targetLabel).fill("50000");
  await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
}
