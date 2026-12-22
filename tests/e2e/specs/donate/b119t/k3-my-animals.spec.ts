import { expect } from "@playwright/test";

import { deleteUpdates } from "../../b32/db";
import { test } from "../../consoleErrors";
import { takePictures } from "../../proofSteps";
import { newestUpdate, texts } from "../b119/donor";
import { rm } from "../receipt/helpers";
import { donorWithAnimals, names } from "./animals";
import { newBellaUpdate } from "./update";

// B-119 K3: the donations (newest first), the follows and the newest update of each campaign.
for (const locale of ["en", "ms"] as const) {
  test(`${locale}: My animals has the donations, the follows and the newest updates`, async ({ page }) => {
    const [t, n, to] = [texts[locale].Donor, names[locale], { en: "to", ms: "untuk" }[locale]];
    let update = "";
    try {
      await donorWithAnimals(page, locale);
      update = await newBellaUpdate(locale);
      await page.goto(`/${locale}/my-animals`);
      const rows = page.locator("#donor-donations + ul > li");
      await expect(rows).toHaveCount(2);
      await expect(rows.nth(0)).toContainText(`${rm("22")} ${to} ${n.bella}`);
      await expect(rows.nth(1)).toContainText(`${rm("21")} ${to} ${n.milo}`);
      const animals = page.locator("#donor-animals + ul > li");
      await expect(animals).toHaveCount(3);
      const animal = (name: string) => animals.filter({ has: page.getByRole("heading", { name, exact: true }) });
      const text = (name: string) => animal(name).locator(".campaign-update-text");
      await expect(text(n.milo)).toHaveText(await newestUpdate(page, "milo-vaccines", locale));
      await expect(text(n.bella)).toHaveText(update);
      await expect(text(n.coco)).toHaveText(await newestUpdate(page, "coco-food", locale));
      await expect(animal(n.coco)).toContainText(t.following);
      for (const name of [n.milo, n.bella]) await expect(animal(name)).not.toContainText(t.following);
      await takePictures(page, locale === "en" ? "k3" : "k3-ms");
    } finally {
      if (update) deleteUpdates(update);
    }
  });
}
