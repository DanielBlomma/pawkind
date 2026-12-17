import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };
import { saveSettings, settingModes } from "./pages";

/**
 * The acceptance tests of the 3-step campaign creation (B-12, criteria 2, 3 and 4, criterion 5 for the steps,
 * and criterion 1 for a new Draft).
 */

const messages = { en, ms };
const locales = ["en", "ms"] as const;

const pdf = { name: "estimate.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF\n") };

/** A real 400×300 PNG photo, drawn by the browser, so that the app can read it. */
async function pngPhoto(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 400;
    canvas.height = 300;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#c08040";
    context.fillRect(0, 0, 400, 300);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  return { name: "bobby.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((result, [key, value]) => result.replace(`{${key}}`, value), text);

/** A pattern for a text in an accessible description. formatMoney puts a no-break space after "RM". */
const pattern = (value: string) => new RegExp(value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll(" ", "\\s"));

async function expectLoaded(image: Locator) {
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
}

for (const locale of locales) {
  const text = messages[locale];
  const t = text.NewCampaign;
  const step = (number: number) => fill(t.stepCount, { step: String(number) });

  test(`${locale}: New campaign makes a Draft in 3 steps, Back keeps the data, and errors show at the fields`, async ({ page }) => {
    const photo = await pngPhoto(page);
    await page.goto(`/${locale}/shelters`);
    await page.getByRole("link", { name: t.title }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/new`);
    const main = page.getByRole("main");
    const heading = main.getByRole("heading", { level: 1 });

    // Step 1: no photo gives an error in the summary (role alert, with the focus) and at the field.
    await expect(heading).toContainText(step(1));
    await main.getByRole("button", { name: t.continue }).click();
    await expect(main.getByRole("alert")).toContainText(t.errors.photoRequired);
    await expect(main.locator(".new-campaign-summary")).toBeFocused();
    const photoInput = main.getByLabel(t.photoLabel);
    await expect(photoInput).toHaveAccessibleDescription(new RegExp(t.errors.photoRequired));
    await expect(photoInput).toHaveAttribute("aria-invalid", "true");

    await photoInput.setInputFiles(photo);
    await expectLoaded(main.getByRole("img", { name: t.photoPreview }));
    await expect(main.getByRole("alert")).toHaveCount(0);
    await main.getByRole("button", { name: t.continue }).click();

    // Step 2: each required field gives its own error. The age is optional.
    await expect(heading).toContainText(step(2));
    await expect(heading).toBeFocused();
    await main.getByRole("button", { name: t.continue }).click();
    const required = [t.errors.animalNameRequired, t.errors.speciesRequired, t.errors.careNeedRequired, t.errors.target.required, t.errors.evidence.required];
    await expect(main.getByRole("alert").getByRole("link")).toHaveText(required);
    await expect(main.getByLabel(t.animalNameLabel)).toHaveAccessibleDescription(t.errors.animalNameRequired);
    await expect(main.getByRole("group", { name: t.speciesLegend })).toHaveAccessibleDescription(t.errors.speciesRequired);
    await expect(main.getByLabel(t.careNeedLabel)).toHaveAccessibleDescription(new RegExp(t.errors.careNeedRequired));
    await expect(main.getByLabel(t.targetLabel)).toHaveAccessibleDescription(new RegExp(t.errors.target.required));
    await expect(main.getByLabel(t.evidenceLabel)).toHaveAccessibleDescription(new RegExp(t.errors.evidence.required));
    await expect(main.getByLabel(t.ageLabel)).not.toHaveAttribute("aria-invalid", "true");

    // A summary link moves the focus to its field.
    await main.getByRole("alert").getByRole("link", { name: t.errors.careNeedRequired }).click();
    await expect(main.getByLabel(t.careNeedLabel)).toBeFocused();

    // The target hint and the errors give the limits RM 50 and RM 50,000.
    const limits = { min: "RM 50", max: "RM 50,000" };
    await expect(main.getByLabel(t.targetLabel)).toHaveAccessibleDescription(pattern(fill(t.targetHint, limits)));
    await main.getByLabel(t.targetLabel).fill("49.99");
    await main.getByRole("button", { name: t.continue }).click();
    await expect(main.getByLabel(t.targetLabel)).toHaveAccessibleDescription(pattern(fill(t.errors.target.min, limits)));
    await main.getByLabel(t.targetLabel).fill("50000.01");
    await main.getByRole("button", { name: t.continue }).click();
    await expect(main.getByLabel(t.targetLabel)).toHaveAccessibleDescription(pattern(fill(t.errors.target.max, limits)));

    await main.getByLabel(t.animalNameLabel).fill("Bobby");
    await main.getByLabel(t.species.dog).check();
    await main.getByLabel(t.careNeedLabel).fill("Surgery on a broken leg");
    await main.getByLabel(t.targetLabel).fill("1,500");
    await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);

    // Back to step 1 and forward again keeps the photo and all facts, also the evidence file.
    await main.getByRole("button", { name: t.back }).click();
    await expect(heading).toContainText(step(1));
    await expectLoaded(main.getByRole("img", { name: t.photoPreview }));
    await expect(main.getByText(fill(t.selectedFile, { name: "bobby.png" }))).toBeVisible();
    await main.getByRole("button", { name: t.continue }).click();
    await expect(heading).toContainText(step(2));
    await expect(main.getByLabel(t.animalNameLabel)).toHaveValue("Bobby");
    await expect(main.getByLabel(t.species.dog)).toBeChecked();
    await expect(main.getByLabel(t.careNeedLabel)).toHaveValue("Surgery on a broken leg");
    await expect(main.getByLabel(t.targetLabel)).toHaveValue("1,500");
    await expect(main.getByText(fill(t.selectedFile, { name: "estimate.pdf" }))).toBeVisible();
    await main.getByRole("button", { name: t.continue }).click();

    // Step 3: the photo and all facts. Back to step 2 and forward again keeps them.
    await expect(heading).toContainText(step(3));
    await main.getByRole("button", { name: t.back }).click();
    await expect(heading).toContainText(step(2));
    await main.getByRole("button", { name: t.continue }).click();
    await expect(heading).toContainText(step(3));
    await expectLoaded(main.getByRole("img", { name: fill(t.photoAlt, { animal: "Bobby" }) }));
    await expect(main.locator("dd")).toHaveText(["Bobby", t.species.dog, t.notProvided, "Surgery on a broken leg", "RM 1,500", "estimate.pdf"]);
    await main.getByRole("button", { name: t.save }).click();

    // The dashboard shows the new campaign first, with its photo and the status Draft as text.
    await expect(page).toHaveURL(`/${locale}/shelters`);
    const cards = main.locator("li");
    await expect(cards).toHaveCount(dashboardCampaigns.length + 1);
    const card = cards.first();
    await expect(card.getByRole("heading", { level: 3 })).toHaveText(fill(t.campaignName, { animal: "Bobby" }));
    await expect(card.getByText(text.Shelter.status.draft, { exact: true })).toBeVisible();
    await expectLoaded(card.locator("img"));

    // A reload in the same tab keeps the Draft. A new tab does not show it.
    await page.reload();
    await expect(cards.first().getByRole("heading", { level: 3 })).toHaveText(fill(t.campaignName, { animal: "Bobby" }));
    const newTab = await page.context().newPage();
    await newTab.goto(`/${locale}/shelters`);
    await expect(newTab.getByRole("main").locator("li")).toHaveCount(dashboardCampaigns.length);
    await expect(newTab.getByText(fill(t.campaignName, { animal: "Bobby" }))).toHaveCount(0);
  });

  test(`${locale}: the photo step works with the keyboard and the native file dialog, without drag and drop`, async ({ page }) => {
    const photo = await pngPhoto(page);
    await page.goto(`/${locale}/shelters/new`);
    const main = page.getByRole("main");
    // Tab to the file input and open the file dialog of the browser with the Space key.
    for (let index = 0; index < 40; index++) {
      await page.keyboard.press("Tab");
      if (await main.getByLabel(t.photoLabel).evaluate((element) => element === document.activeElement)) break;
    }
    await expect(main.getByLabel(t.photoLabel)).toBeFocused();
    const chooser = page.waitForEvent("filechooser");
    await page.keyboard.press("Space");
    await (await chooser).setFiles(photo);
    await expectLoaded(main.getByRole("img", { name: t.photoPreview }));
    // Continue with the keyboard.
    await page.keyboard.press("Tab");
    await expect(main.getByRole("button", { name: t.continue })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(main.getByRole("heading", { level: 1 })).toContainText(step(2));
  });

  for (const mode of settingModes) {
    test(`${locale}: at 320 CSS px each step has no horizontal scroll, targets are 44×44 or more, and axe finds no serious issue (${mode.name})`, async ({ page }) => {
      const photo = await pngPhoto(page);
      await saveSettings(page, mode.storage);
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(`/${locale}/shelters/new`);
      const main = page.getByRole("main");

      async function check() {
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

      // Step 1, with the errors and with the preview.
      await main.getByRole("button", { name: t.continue }).click();
      await expect(main.getByRole("alert")).toBeVisible();
      await check();
      await main.getByLabel(t.photoLabel).setInputFiles(photo);
      await expectLoaded(main.getByRole("img", { name: t.photoPreview }));
      await check();
      const preview = (await main.getByRole("img", { name: t.photoPreview }).boundingBox())!;
      expect(preview.x + preview.width).toBeLessThanOrEqual(320);

      // Step 2, with all errors.
      await main.getByRole("button", { name: t.continue }).click();
      await main.getByRole("button", { name: t.continue }).click();
      await expect(main.getByRole("alert").getByRole("link")).toHaveCount(5);
      await check();

      // Step 3.
      await main.getByLabel(t.animalNameLabel).fill("Bobby");
      await main.getByLabel(t.species.other).check();
      await main.getByLabel(t.careNeedLabel).fill("Food and a warm bed for the cold season");
      await main.getByLabel(t.targetLabel).fill("50000");
      await main.getByLabel(t.evidenceLabel).setInputFiles(pdf);
      await main.getByRole("button", { name: t.continue }).click();
      await expect(main.getByRole("heading", { level: 1 })).toContainText(step(3));
      await check();
    });
  }
}
