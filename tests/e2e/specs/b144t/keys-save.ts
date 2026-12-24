import { expect, type FileChooser } from "@playwright/test";

import { fill } from "../b12-new-helpers";
import { pdf, stepText } from "../b12t";
import type { Form, Kind } from "./form";
import { chooseWithSpace, press, tabTo } from "./keys";

/** The live region of the form gets the announcement of the type; the accessibility tree has the text. */
export async function expectAnnounced(f: Form, kind: Kind) {
  const announce = fill(f.t.speciesSuggestedAnnounce, { species: f.t.species[kind] });
  await expect(f.page.locator('p[aria-live="polite"][data-b144="same"]')).toHaveText(announce);
  await expect(f.live).toMatchAriaSnapshot(`- paragraph: ${JSON.stringify(announce)}`);
}

/** The other facts, Continue and Save with the keyboard only. The new Draft on the dashboard has the type. */
export async function keysToSave(f: Form, dialogs: FileChooser[], name: string, kind: Kind) {
  const { page, main, t } = f;
  await tabTo(page, main.getByLabel(t.careNeedLabel));
  await page.keyboard.type("Vet check");
  await tabTo(page, main.getByLabel(t.targetLabel));
  await page.keyboard.type("500");
  await tabTo(page, main.getByLabel(t.evidenceLabel));
  await chooseWithSpace(page, dialogs, pdf);
  await press(page, main.getByRole("button", { name: t.continue }), "Enter");
  await expect(main.locator("h1")).toContainText(stepText(f.locale, 3));
  await press(page, main.getByRole("button", { name: t.save }), "Enter");
  await expect(page).toHaveURL(`/${f.locale}/shelters/demo`);
  await expect(main.locator("li").first()).toContainText(`${name} · ${t.species[kind]}`);
}
