import { expect, type Locator } from "@playwright/test";

import { expectSeen } from "../b122t/see";
import { next, type Form, type Kind } from "./form";

/** Step 3 shows the type, Save opens the dashboard, and the new Draft keeps the type, also after a reload. */
export async function saveAndCheck(f: Form, name: string, kind: Kind) {
  await next(f, 3);
  await expect(f.main.locator("dd").nth(1)).toHaveText(f.t.species[kind]);
  await f.main.getByRole("button", { name: f.t.save }).click();
  await expect(f.page).toHaveURL(`/${f.locale}/shelters/demo`);
  const card = f.main.locator("li").first();
  const line = `${name} · ${f.t.species[kind]}`;
  await expect(card).toContainText(line);
  await f.page.reload();
  await expect(f.main.locator("li").first()).toContainText(line);
  const stored = await f.page.evaluate(() => JSON.parse(sessionStorage.getItem("pawkind-new-campaigns") ?? "[]"));
  expect([stored[0].animalName, stored[0].species]).toEqual([name, kind]);
}

/** The element is seen at 1280 and 390 CSS px. The pictures go to BEVIS_DIR (name-1280.png), only when it is set. */
export async function pictures(f: Form, name: string, seen: Locator) {
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await f.page.setViewportSize({ width, height });
    await seen.scrollIntoViewIfNeeded();
    await expectSeen(seen);
    const scroll = await f.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(scroll).toBeLessThanOrEqual(0);
    if (process.env.BEVIS_DIR) await f.page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png`, fullPage: true });
  }
}
