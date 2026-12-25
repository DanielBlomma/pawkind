import { expect } from "@playwright/test";

import { next, type Form, type Kind } from "./form";
import { leaveSaved } from "../b180/saved";

/** Step 3 shows the type, the dashboard opens, and the new Draft keeps the type, also after a reload. */
export async function saveAndCheck(f: Form, name: string, kind: Kind) {
  await next(f, 3);
  await expect(f.main.locator("#nc-story-sources dd").nth(1)).toHaveText(f.t.species[kind]);
  await leaveSaved(f.page, f.locale);
  await expect(f.page).toHaveURL(`/${f.locale}/shelters/demo`);
  const card = f.main.locator("li").first();
  const line = `${name} · ${f.t.species[kind]}`;
  await expect(card).toContainText(line);
  await f.page.reload();
  await expect(f.main.locator("li").first()).toContainText(line);
  const stored = await f.page.evaluate(() => JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}").campaigns);
  expect([stored[0].animalName, stored[0].species]).toEqual([name, kind]);
}
