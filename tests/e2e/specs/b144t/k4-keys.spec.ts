import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { seriousAxeIssues } from "../axeSteps";
import { test } from "../consoleErrors";
import { expectSuggested } from "./checks";
import { form, open, photo } from "./form";
import { hold, reply, sent } from "./hold";
import { chooseWithSpace, fileDialogs, press, tabTo } from "./keys";
import { expectAnnounced, keysToSave } from "./keys-save";
import { shots, writeShots } from "./shots";

/** B-144 criterion 4: the live region announces the suggestion when it comes, and all steps work with the keyboard. */
for (const locale of locales) {
  test(`K4 ${locale}: the suggestion is announced, and the keyboard changes the type and saves`, async ({ page }) => {
    const f = form(page, locale);
    const routes = await hold(page);
    const dialogs = fileDialogs(page);
    await open(f);
    await tabTo(page, f.photoInput);
    await chooseWithSpace(page, dialogs, photo("cat.jpg"));
    await sent(routes, 1);
    await expect(f.live).toHaveCount(1);
    await expect(f.live).toHaveText("");
    await f.live.evaluate((element) => element.setAttribute("data-b144", "same"));
    await press(page, f.main.getByRole("button", { name: f.t.continue }), "Enter");
    const name = f.main.getByLabel(f.t.animalNameLabel);
    await press(page, name, "M");
    await routes[0].fulfill(reply("cat"));
    await expectAnnounced(f, "cat");
    await expect(name).toBeFocused();
    await expectSuggested(f, "cat");
    expect(await seriousAxeIssues(page)).toEqual([]);
    await page.keyboard.type("ilo");
    await expect(name).toHaveValue("Milo");
    await press(page, f.radio("cat"), "ArrowDown");
    await expect(f.radio("dog")).toBeChecked();
    await expect(f.hint).toHaveCount(0);
    await expect(f.live).toHaveText("");
    const pictures = await shots(f, f.group);
    await keysToSave(f, dialogs, "Milo", "dog");
    if (locale === "en") writeShots("k4", pictures);
  });
}
