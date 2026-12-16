import { readFileSync } from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

import { campaignViews, type CampaignView } from "../../../apps/web/lib/campaigns";
import { formatMoney } from "../../../apps/web/lib/money";
import { saveSettings, settingModes } from "./pages";

/** The acceptance tests of the campaign page (B-8, criteria 1 to 5). */

type Locale = "en" | "ms";

// Each test fails on a page error or a console error. A not-found test allows only the one 404 of its own document.
const test = base.extend<{ errors: { allowDocument404: (path: string) => void } }>({
  errors: [async ({ page, baseURL }, use) => {
    const list: { text: string; url: string }[] = [];
    const pageErrors: string[] = [];
    const documents: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") list.push({ text: message.text(), url: message.location().url });
    });
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await use({ allowDocument404: (path) => documents.push(new URL(path, baseURL).href) });
    expect(pageErrors).toEqual([]);
    // Each allowed document removes one matching console error. All other console errors stay and fail the test.
    const rest = list.filter((error) => {
      const index = documents.findIndex((url) => error.url === url && error.text.includes("status of 404"));
      if (index === -1) return true;
      documents.splice(index, 1);
      return false;
    });
    expect(rest).toEqual([]);
  }, { auto: true }],
});

const messages = (locale: Locale) =>
  JSON.parse(readFileSync(path.join(import.meta.dirname, `../../../apps/web/messages/${locale}.json`), "utf8"));

/** The screenshots of the proof go to BEVIS_DIR, only when it is set. The picture is the viewport at the given element. */
async function proof(page: Page, name: string, at: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await at.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: path.join(dir, `${name}.png`) });
}

const locales = ["en", "ms"] as const;
const widths = [1280, 390] as const;
const byId = (id: string) => campaignViews.find((view) => view.campaign.id === id)!;

function percent(locale: Locale, raised: number, target: number) {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(raised / target);
}

function progressText(locale: Locale, raised: number, target: number) {
  return (messages(locale).Campaign.progress as string)
    .replace("{raised}", formatMoney(raised, locale))
    .replace("{target}", formatMoney(target, locale))
    .replace("{percent}", percent(locale, raised, target));
}

/** The branch of the ICU select of Campaign.imageAlt for the species, with the animal name. */
function altText(locale: Locale, { animal }: CampaignView) {
  const source = messages(locale).Campaign.imageAlt as string;
  const branch = source.match(new RegExp(`\\b${animal.species} \\{([^{}]*\\{animal\\}[^{}]*)\\}`))![1];
  return branch.replace("{animal}", animal.name);
}

const fill = (template: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, value), template);

/** The headings of the page from the accessibility tree, as [level, name]. */
async function headings(page: Page) {
  const snapshot = await page.locator("body").ariaSnapshot();
  return [...snapshot.matchAll(/heading "(.*)" \[level=(\d)\]/g)].map((match) => [Number(match[2]), match[1]] as const);
}

// K1: the target, the raised amount, the purpose, the verification source and the progress as text.
for (const locale of locales) {
  test(`K1 /${locale} each campaign page shows its target, raised amount, purpose, source and progress as text`, async ({ page }) => {
    const t = messages(locale).Campaign;
    for (const { campaign } of campaignViews) {
      await page.goto(`/${locale}/campaigns/${campaign.id}`);
      const main = page.getByRole("main");
      await expect(main.getByText(campaign.purpose[locale], { exact: true })).toBeVisible();
      await expect(main.getByText(campaign.verification[locale], { exact: true })).toBeVisible();
      await expect(main.getByRole("term")).toHaveText([t.target, t.raised]);
      await expect(main.getByRole("definition")).toHaveText([formatMoney(campaign.target, locale), formatMoney(campaign.raised, locale)]);
      await expect(main.getByText(progressText(locale, campaign.raised, campaign.target), { exact: true })).toBeVisible();
      // The bar only repeats the text: it is hidden from screen readers and its fill gives the same value.
      const bar = main.locator(".campaign-bar");
      await expect(bar).toHaveAttribute("aria-hidden", "true");
      const ratio = await bar.evaluate((element) => {
        const fill = element.firstElementChild!.getBoundingClientRect().width;
        return fill / element.clientWidth;
      });
      expect(ratio, campaign.id).toBeCloseTo(Math.min(campaign.raised / campaign.target, 1), 1);
    }
  });
}

test("K1 a campaign at 0% and a campaign at 100% show the progress as text", async ({ page }) => {
  await page.goto("/en/campaigns/putih-food");
  await expect(page.getByRole("main").getByText("RM 0 raised of RM 600 (0%)", { exact: true })).toBeVisible();
  await page.goto("/ms/campaigns/coco-food");
  await expect(page.getByRole("main").getByText("RM 400 terkumpul daripada RM 400 (100%)", { exact: true })).toBeVisible();
});

for (const width of widths) {
  test(`K1 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/milo-vaccines");
    await expect(page.getByText("RM 120 raised of RM 500 (24%)", { exact: true })).toBeVisible();
    await proof(page, `k1-${width}`, page.locator(".campaign-progress"));
  });
}

// K2: one h1, a logical heading sequence and a meaningful alt text.
for (const locale of locales) {
  test(`K2 /${locale} each campaign page has one h1, no skipped heading level and a meaningful alt text`, async ({ page }) => {
    const t = messages(locale).Campaign;
    for (const view of campaignViews) {
      const { campaign, animal } = view;
      await page.goto(`/${locale}/campaigns/${campaign.id}`);
      const list = await headings(page);
      expect(list.filter(([level]) => level === 1), campaign.id).toEqual([[1, campaign.name[locale]]]);
      for (let i = 1; i < list.length; i++) expect(list[i][0], `${campaign.id} ${list[i][1]}`).toBeLessThanOrEqual(list[i - 1][0] + 1);
      const main = page.getByRole("main");
      await expect(main.getByRole("heading").first()).toHaveText(campaign.name[locale]);
      await expect(main.getByRole("heading", { level: 2 })).toHaveText([
        t.purposeTitle,
        t.verificationTitle,
        fill(t.storyTitle, { animal: animal.name }),
        t.shelterTitle,
        t.updatesTitle,
      ]);
      // The one image has a name that says what it shows and that it is not a photo of this animal.
      const image = main.getByRole("img");
      await expect(image).toHaveCount(1);
      await expect(image).toHaveAccessibleName(altText(locale, view));
      await expect(image).toHaveAccessibleName(new RegExp(animal.name));
      expect(await image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0), campaign.id).toBe(true);
    }
  });
}

for (const width of widths) {
  test(`K2 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/bella-leg-surgery");
    await expect(page.getByRole("img", { name: "A demo drawing of a dog, not a photo of Bella" })).toBeVisible();
    await proof(page, `k2-${width}`, page.getByRole("heading", { level: 1 }));
  });
}

// K3: the Donate button opens the donation flow for this campaign.
async function expectFlowOf(page: Page, locale: Locale, { campaign, animal, shelter }: CampaignView) {
  const t = messages(locale).Donate;
  await expect(page).toHaveURL(`/${locale}/campaigns/${campaign.id}/donate`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(t.title, { animal: animal.name }));
  await expect(page.getByText(fill(t.recipient, { campaign: campaign.name[locale], shelter: shelter.name }), { exact: true })).toBeVisible();
}

async function expectReviewOf(page: Page, locale: Locale, { campaign, shelter }: CampaignView) {
  const t = messages(locale).Donate;
  await page.getByRole("radio", { name: formatMoney(20, locale) }).check();
  await page.getByRole("button", { name: t.continue }).click();
  await expect(page).toHaveURL(`/${locale}/campaigns/${campaign.id}/donate/review?amount=20`);
  await expect(page.locator(".donate-summary dd")).toHaveText([formatMoney(20, locale), t.changeAmount, campaign.name[locale], shelter.name]);
}

for (const locale of locales) {
  test(`K3 /${locale} the Donate button of each campaign opens the donation flow of that campaign`, async ({ page }) => {
    for (const view of campaignViews) {
      await page.goto(`/${locale}/campaigns/${view.campaign.id}`);
      await page.getByRole("link", { name: fill(messages(locale).Campaign.donate, { animal: view.animal.name }) }).click();
      await expectFlowOf(page, locale, view);
      await expectReviewOf(page, locale, view);
    }
  });
}

test("K3 the Donate button works with the keyboard only", async ({ page }) => {
  const view = byId("rimau-eye-treatment");
  await page.goto("/ms/campaigns/rimau-eye-treatment");
  const donate = page.getByRole("link", { name: "Derma kepada Rimau" });
  for (let i = 0; i < 30 && !(await donate.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(donate).toBeFocused();
  await page.keyboard.press("Enter");
  await expectFlowOf(page, "ms", view);
});

for (const width of widths) {
  test(`K3 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/lucky-rescue");
    await page.getByRole("link", { name: "Donate to Lucky" }).click();
    await expectFlowOf(page, "en", byId("lucky-rescue"));
    await proof(page, `k3-${width}`, page.getByRole("heading", { level: 1 }));
  });
}

// K4: an unknown campaign id shows a clear not-found page with a link to the browse page.
const unknownIds = [
  { name: "an unknown id", id: "xyz" },
  { name: "an id with a trailing dot, as from a link at the end of a sentence", id: "milo-vaccines." },
  { name: "an id in capital letters", id: "MILO-VACCINES" },
  // No dot in these two ids: the trailing dot test above covers a dot.
  { name: "an id with HTML and a script", id: encodeURIComponent('<img src=x onerror="alert(1)"><script>alert(2)</script>') },
  { name: "an id with an encoded slash", id: encodeURIComponent("milo/vaccines") },
  { name: "a Unicode id", id: encodeURIComponent("kucing-✓-ü") },
  { name: "an id of 3000 characters", id: "x".repeat(3000) },
];

for (const locale of locales) {
  for (const { name, id } of unknownIds) {
    for (const suffix of ["", "/donate"]) {
      test(`K4 /${locale}/campaigns/{id}${suffix} with ${name} shows the not-found page in ${locale}`, async ({ page, errors }) => {
        errors.allowDocument404(`/${locale}/campaigns/${id}${suffix}`);
        const t = messages(locale);
        let dialog = false;
        page.on("dialog", async (opened) => {
          dialog = true;
          await opened.dismiss();
        });
        const response = await page.goto(`/${locale}/campaigns/${id}${suffix}`);
        expect(response?.status()).toBe(404);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page).toHaveTitle(`${t.Campaign.notFoundTitle} – ${t.Metadata.title}`);
        const main = page.getByRole("main");
        await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.notFoundTitle);
        await expect(main.getByText(t.Campaign.notFoundText, { exact: true })).toBeVisible();
        expect(dialog).toBe(false);

        await main.getByRole("link", { name: t.Campaign.notFoundLink }).click();
        await expect(page).toHaveURL(`/${locale}`);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Browse.title);
      });
    }
  }
}

for (const width of widths) {
  test(`K4 proof at ${width} CSS px`, async ({ page, errors }) => {
    errors.allowDocument404("/ms/campaigns/xyz");
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ms/campaigns/xyz");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kempen tidak ditemui");
    await proof(page, `k4-${width}`, page.locator("body"));
  });
}

// K5: axe-core, 320 CSS px and 200% zoom.
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const pagePaths = [...campaignViews.map((view) => `/campaigns/${view.campaign.id}`), "/campaigns/xyz"];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const pagePath of pagePaths) {
      test(`K5 /${locale}${pagePath} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page, errors }) => {
        if (pagePath.endsWith("/xyz")) errors.allowDocument404(`/${locale}${pagePath}`);
        await saveSettings(page, mode.storage);
        await page.goto(`/${locale}${pagePath}`);
        await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
        const select = page.getByRole("banner").getByRole("combobox");
        const themes = await select.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
        expect(themes.length).toBeGreaterThan(1);
        for (const theme of themes) {
          await select.selectOption(theme);
          const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
          const issues = results.violations
            .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
            .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
          expect(issues, `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
}

/** No horizontal scroll, no element outside the page and no heading word that breaks inside the word. */
async function expectReflow(page: Page) {
  const result = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside = [...document.body.querySelectorAll("*")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5);
      })
      .map((element) => element.outerHTML.slice(0, 80));
    const broken = [...document.querySelectorAll("h1, h2")].flatMap((heading) =>
      (heading.textContent ?? "").split(/\s+/).filter((word) => {
        const probe = document.createElement("span");
        probe.style.whiteSpace = "nowrap";
        probe.textContent = word;
        heading.append(probe);
        const tooWide = probe.getBoundingClientRect().width > heading.clientWidth + 0.5;
        probe.remove();
        return tooWide;
      }),
    );
    return { scroll: document.documentElement.scrollWidth - width, outside, broken };
  });
  expect(result).toEqual({ scroll: 0, outside: [], broken: [] });
}

const viewports = [
  { name: "320 CSS px", picture: "k5-320", width: 320, height: 640 },
  // 1280x720 at 200% zoom gives the same CSS width as 640x360 (memory #2177).
  { name: "200% zoom", picture: "k5-200", width: 640, height: 360 },
];

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const mode of settingModes) {
      for (const locale of locales) {
        test(`K5 /${locale} each campaign page shows all its content without horizontal scroll (${mode.name})`, async ({ page }) => {
          const t = messages(locale).Campaign;
          await saveSettings(page, mode.storage);
          for (const view of campaignViews) {
            const { campaign, animal, shelter } = view;
            await page.goto(`/${locale}/campaigns/${campaign.id}`);
            const main = page.getByRole("main");
            await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
            await expect(main.getByText(t.demoLabel, { exact: true })).toBeVisible();
            await expect(main.getByRole("img", { name: altText(locale, view) })).toBeVisible();
            await expect(main.getByText(progressText(locale, campaign.raised, campaign.target), { exact: true })).toBeVisible();
            await expect(main.getByText(campaign.purpose[locale], { exact: true })).toBeVisible();
            await expect(main.getByRole("definition").first()).toBeVisible();
            await expect(main.getByRole("definition")).toHaveText([formatMoney(campaign.target, locale), formatMoney(campaign.raised, locale)]);
            await expect(main.getByRole("definition").last()).toBeVisible();
            await expect(main.getByText(campaign.verification[locale], { exact: true })).toBeVisible();
            await expect(main.getByText(campaign.story[locale], { exact: true })).toBeVisible();
            await expect(main.getByText(fill(t.shelterText, { shelter: shelter.name, location: messages(locale).Locations[shelter.location] }), { exact: true })).toBeVisible();
            if (campaign.updates.length === 0) await expect(main.getByText(t.noUpdates, { exact: true })).toBeVisible();
            for (const update of campaign.updates) await expect(main.getByText(update.text[locale], { exact: true })).toBeVisible();
            await expectReflow(page);

            const donate = main.getByRole("link", { name: fill(t.donate, { animal: animal.name }) });
            await expect(donate).toBeVisible();
            const box = (await donate.boundingBox())!;
            expect(box.width, campaign.id).toBeGreaterThanOrEqual(44);
            expect(box.height, campaign.id).toBeGreaterThanOrEqual(44);
          }
          // The Donate link opens the flow also at this width.
          const view = campaignViews[campaignViews.length - 1];
          await page.getByRole("link", { name: fill(t.donate, { animal: view.animal.name }) }).click();
          await expectFlowOf(page, locale, view);
        });

        test(`K5 /${locale} the not-found page has its text and link without horizontal scroll (${mode.name})`, async ({ page, errors }) => {
          errors.allowDocument404(`/${locale}/campaigns/xyz`);
          const t = messages(locale).Campaign;
          await saveSettings(page, mode.storage);
          await page.goto(`/${locale}/campaigns/xyz`);
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.notFoundTitle);
          await expect(page.getByText(t.notFoundText, { exact: true })).toBeVisible();
          await expect(page.getByRole("link", { name: t.notFoundLink })).toBeVisible();
          await expectReflow(page);
        });
      }
    }

    test(`K5 proof at ${viewport.name}`, async ({ page }) => {
      await page.goto("/ms/campaigns/milo-vaccines");
      await expectReflow(page);
      await proof(page, viewport.picture, page.locator(".campaign-progress"));
    });
  });
}

for (const width of widths) {
  test(`K5 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ms/campaigns/putih-food");
    await page.getByRole("banner").getByRole("combobox").selectOption("high-contrast");
    await expectReflow(page);
    await proof(page, `k5-${width}`, page.getByRole("heading", { level: 1 }));
  });
}
