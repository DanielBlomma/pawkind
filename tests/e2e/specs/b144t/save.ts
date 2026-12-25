import { expect } from "@playwright/test";

import { next, type Form, type Kind } from "./form";

/** Step 3 shows the type, Save opens the dashboard, and the new Draft keeps the type, also after a reload. */
export async function saveAndCheck(f: Form, name: string, kind: Kind) {
  await next(f, 3);
  await expect(f.main.locator("#nc-story-sources dd").nth(1)).toHaveText(f.t.species[kind]);
  await f.main.getByRole("button", { name: f.t.save }).click();
  await expect(f.page).toHaveURL(`/${f.locale}/shelters/demo`);
  const card = f.main.locator("li").first();
  const line = `${name} · ${f.t.species[kind]}`;
  await expect(card).toContainText(line);
  await f.page.reload();
  await expect(f.main.locator("li").first()).toContainText(line);
  const stored = await f.page.evaluate(() => JSON.parse(localStorage.getItem("pawkind-demo") ?? "{}").campaigns);
  expect([stored[0].animalName, stored[0].species]).toEqual([name, kind]);
}
