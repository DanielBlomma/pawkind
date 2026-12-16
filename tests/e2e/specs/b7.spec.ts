import { readFileSync } from "node:fs";
import path from "node:path";

import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Locator, type Page } from "@playwright/test";

import { campaignViews } from "../../../apps/web/lib/campaigns";
import { formatMoney } from "../../../apps/web/lib/money";
import { saveSettings, settingModes } from "./pages";

/** The acceptance tests of the browse page (B-7, criteria 1 to 5). */

type Locale = "en" | "ms";

// Each test fails on a console error or a page error, unless the test allows the error.
const test = base.extend<{ errors: { list: string[]; allow: (match: (text: string) => boolean) => void } }>({
  errors: [async ({ page }, use) => {
    const list: string[] = [];
    // Task 3 builds the campaign page. Until then, the prefetch of a card link gets a 404, which is not this task.
    const allowed: ((text: string) => boolean)[] = [(text) => /status of 404 .*\/(en|ms)\/campaigns\/[\w-]+(\?|$)/.test(text)];
    const pageErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") list.push(`${message.text()} ${message.location().url}`);
    });
    // A page error always fails. The exceptions apply only to console errors.
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await use({ list, allow: (match) => allowed.push(match) });
    expect(pageErrors).toEqual([]);
    expect(list.filter((text) => !allowed.some((match) => match(text)))).toEqual([]);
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

const cards = (page: Page) => page.locator(".browse-list > li");
const status = (page: Page) => page.getByRole("status").filter({ hasText: /campaigns? found|kempen dijumpai/ });
const search = (page: Page, locale: Locale) => page.getByRole("searchbox", { name: messages(locale).Browse.searchLabel });
const select = (page: Page, locale: Locale, label: "speciesLabel" | "locationLabel" | "causeLabel") =>
  page.getByRole("combobox", { name: messages(locale).Browse[label], exact: true });

const nameOf = (id: string, locale: Locale) => campaignViews.find((view) => view.campaign.id === id)!.campaign.name[locale];
const allIds = campaignViews.map((view) => view.campaign.id);

function countText(locale: Locale, count: number) {
  if (locale === "en") return count === 0 ? "No campaigns found" : count === 1 ? "1 campaign found" : `${count} campaigns found`;
  return count === 0 ? "Tiada kempen dijumpai" : `${count} kempen dijumpai`;
}

function progressText(locale: Locale, raised: number, target: number) {
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(raised / target);
  return (messages(locale).Campaign.progress as string)
    .replace("{raised}", formatMoney(raised, locale))
    .replace("{target}", formatMoney(target, locale))
    .replace("{percent}", percent);
}

/** The list shows exactly these campaigns in this sequence, and the live region says the same count. */
async function expectList(page: Page, locale: Locale, ids: string[]) {
  await expect(status(page)).toHaveText(countText(locale, ids.length));
  await expect(cards(page).getByRole("heading", { level: 2 })).toHaveText(ids.map((id) => nameOf(id, locale)));
  await expect(cards(page)).toHaveCount(ids.length);
}

const widths = [1280, 390] as const;
const locales = ["en", "ms"] as const;

// K1: the cards with name, purpose, target, progress as text and a Demo label.
for (const width of widths) {
  for (const locale of locales) {
    test(`K1 /${locale} at ${width} CSS px shows each campaign as a card with all its facts`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await expect(cards(page)).toHaveCount(campaignViews.length);
      for (const [index, { campaign }] of campaignViews.entries()) {
        const card = cards(page).nth(index);
        const link = card.getByRole("heading", { level: 2 }).getByRole("link");
        await expect(link).toHaveText(campaign.name[locale]);
        await expect(link).toHaveAttribute("href", `/${locale}/campaigns/${campaign.id}`);
        await expect(card.getByText(campaign.purpose[locale], { exact: true })).toBeVisible();
        await expect(card.getByText("Demo", { exact: true })).toBeVisible();
        await expect(card.getByText(progressText(locale, campaign.raised, campaign.target), { exact: true })).toBeVisible();
      }
      if (locale === "en") await proof(page, `k1-${width}`, cards(page).first());
    });
  }
}

test("K1 the photo does not change the sequence of the campaigns", async ({ page, errors }) => {
  // Other drawings for each species: the sequence stays the fixture sequence.
  const swap: Record<string, string> = { cat: "dog", dog: "rabbit", rabbit: "cat" };
  await page.route("**/demo/*.svg", async (route) => {
    const species = route.request().url().match(/demo\/(\w+)\.svg/)![1];
    const response = await route.fetch({ url: route.request().url().replace(`${species}.svg`, `${swap[species]}.svg`) });
    await route.fulfill({ response });
  });
  await page.goto("/en");
  await expectList(page, "en", allIds);
  await expect(cards(page).first().locator("img")).toHaveJSProperty("complete", true);

  // No image at all: the same cards in the same sequence.
  await page.unroute("**/demo/*.svg");
  await page.route("**/demo/*.svg", (route) => route.abort());
  errors.allow((text) => text.includes("net::ERR_FAILED") && /\/demo\/\w+\.svg/.test(text));
  await page.reload();
  await expectList(page, "en", allIds);
});

// K2: the search and each filter change the list, and the live region gives the count.
for (const width of widths) {
  test(`K2 at ${width} CSS px the search and each filter change the list and the announced count`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en");
    const live = status(page);
    await expect(live).toHaveCount(1);
    await expect(live).toHaveText("8 campaigns found");
    // The live region is on the page before the change and stays the same element, so a screen reader reads each new count.
    const region = await live.elementHandle();
    const regionText = () => region!.evaluate((element) => (element.isConnected ? element.textContent : "removed"));

    const box = search(page, "en");
    await box.fill("milo");
    await expectList(page, "en", ["milo-vaccines"]);
    expect(await regionText()).toBe("1 campaign found");

    await box.fill("  MILO  ");
    await expectList(page, "en", ["milo-vaccines"]);

    await box.fill("paws haven");
    await expectList(page, "en", ["milo-vaccines", "putih-food", "max-sterilisation"]);
    expect(await regionText()).toBe("3 campaigns found");

    await box.fill("");
    await expectList(page, "en", allIds);

    await select(page, "en", "speciesLabel").selectOption("cat");
    await expectList(page, "en", ["milo-vaccines", "oyen-sterilisation", "rimau-eye-treatment"]);
    await select(page, "en", "speciesLabel").selectOption("");

    await select(page, "en", "locationLabel").selectOption("penang");
    await expectList(page, "en", ["coco-food", "rimau-eye-treatment"]);
    await select(page, "en", "locationLabel").selectOption("");

    await select(page, "en", "causeLabel").selectOption("sterilisation");
    await expectList(page, "en", ["oyen-sterilisation", "max-sterilisation"]);
    expect(await regionText()).toBe("2 campaigns found");
    await select(page, "en", "causeLabel").selectOption("");

    // Two filters together.
    await select(page, "en", "speciesLabel").selectOption("cat");
    await select(page, "en", "locationLabel").selectOption("penang");
    await expectList(page, "en", ["rimau-eye-treatment"]);
    await proof(page, `k2-${width}`, search(page, "en"));

    // The search and a filter together.
    await select(page, "en", "locationLabel").selectOption("");
    await box.fill("vaccines");
    await expectList(page, "en", ["milo-vaccines"]);
    expect(await regionText()).toBe("1 campaign found");
  });
}

test("K2 /ms the search finds the Malay text and the count is in Malay", async ({ page }) => {
  await page.goto("/ms");
  await expectList(page, "ms", allIds);
  await search(page, "ms").fill("VAKSIN");
  await expectList(page, "ms", ["milo-vaccines"]);
  await search(page, "ms").fill("");
  await select(page, "ms", "causeLabel").selectOption("food");
  await expectList(page, "ms", ["coco-food", "putih-food"]);
});

// K3: no result, the page says so and gives a way to clear the search and the filters.
for (const width of widths) {
  for (const locale of locales) {
    test(`K3 /${locale} at ${width} CSS px says that no campaign agrees and clears the search and the filters`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      const text = messages(locale).Browse;
      const clear = page.getByRole("button", { name: text.clear });
      const noResult = page.getByText(text.noResults, { exact: true });
      await expect(clear).toHaveCount(0);
      await expect(noResult).toHaveCount(0);

      // Only spaces in the search field is no search.
      await search(page, locale).fill("   ");
      await expectList(page, locale, allIds);
      await expect(noResult).toHaveCount(0);

      // A search with no result.
      await search(page, locale).fill("zebra");
      await expectList(page, locale, []);
      await expect(noResult).toBeVisible();
      await expect(clear).toBeVisible();
      await clear.click();
      await expectList(page, locale, allIds);
      await expect(search(page, locale)).toBeFocused();
      await expect(search(page, locale)).toHaveValue("");
      await expect(noResult).toHaveCount(0);

      // Filters with no result: a search, three filters, then one clear.
      await search(page, locale).fill("a");
      await select(page, locale, "speciesLabel").selectOption("rabbit");
      await select(page, locale, "locationLabel").selectOption("johor");
      await select(page, locale, "causeLabel").selectOption("medical");
      await expectList(page, locale, []);
      await expect(noResult).toBeVisible();
      if (locale === "en") await proof(page, `k3-${width}`, search(page, locale));
      await clear.click();
      await expectList(page, locale, allIds);
      await expect(search(page, locale)).toHaveValue("");
      for (const label of ["speciesLabel", "locationLabel", "causeLabel"] as const) {
        await expect(select(page, locale, label)).toHaveValue("");
      }
      await expect(search(page, locale)).toBeFocused();
      await expect(clear).toHaveCount(0);
    });
  }
}

// K4: the progress shows as text and as a bar, and the bar is not the only signal.
for (const width of widths) {
  test(`K4 at ${width} CSS px each card shows the progress as text and as a bar with the same value`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en");
    for (const [index, { campaign }] of campaignViews.entries()) {
      const card = cards(page).nth(index);
      await expect(card.getByText(progressText("en", campaign.raised, campaign.target), { exact: true })).toBeVisible();
      const bar = card.locator(".campaign-bar");
      await expect(bar).toBeVisible();
      await expect(bar).toHaveAttribute("aria-hidden", "true");
      const { content, fill } = await bar.evaluate((element) => ({
        content: element.clientWidth,
        fill: element.firstElementChild!.getBoundingClientRect().width,
      }));
      expect(content, campaign.id).toBeGreaterThan(0);
      expect(Math.abs(fill - (content * Math.min(campaign.raised / campaign.target, 1))), campaign.id).toBeLessThanOrEqual(1);
    }
    // Putih has 0% and Coco has 100%: the text gives the value also when the bar is empty or full.
    await expect(page.getByText("RM 0 raised of RM 600 (0%)", { exact: true })).toBeVisible();
    await expect(page.getByText("RM 400 raised of RM 400 (100%)", { exact: true })).toBeVisible();
    await proof(page, `k4-${width}`, cards(page).nth(4));
  });
}

// K5: axe-core in each state of the list, 320 CSS px and the keyboard only.
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const states: { name: string; act: (page: Page, locale: Locale) => Promise<unknown> }[] = [
  { name: "filtered", act: (page, locale) => select(page, locale, "speciesLabel").selectOption("cat") },
  { name: "no result", act: (page, locale) => search(page, locale).fill("zebra") },
];

for (const mode of settingModes) {
  for (const locale of locales) {
    for (const state of states) {
      test(`K5 /${locale} ${state.name} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await saveSettings(page, mode.storage);
        await page.goto(`/${locale}`);
        await state.act(page, locale);
        if (state.name === "no result") await expect(page.getByRole("button", { name: messages(locale).Browse.clear })).toBeVisible();
        else await expect(status(page)).toHaveText(countText(locale, 3));
        const themes = page.getByRole("banner").getByRole("combobox");
        const values = await themes.locator("option").evaluateAll((options) =>
          options.map((option) => (option as HTMLOptionElement).value),
        );
        expect(values.length).toBeGreaterThan(1);
        for (const theme of values) {
          await themes.selectOption(theme);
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

async function overflow(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const outside = [...document.body.querySelectorAll("*")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5);
      })
      .map((element) => element.outerHTML.slice(0, 80));
    return { scroll: document.documentElement.scrollWidth - width, outside };
  });
}

for (const mode of settingModes) {
  for (const locale of locales) {
    test(`K5 /${locale} at 320 CSS px has no horizontal scroll in each state of the list (${mode.name})`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await saveSettings(page, mode.storage);
      await page.goto(`/${locale}`);
      expect(await overflow(page)).toEqual({ scroll: 0, outside: [] });
      await select(page, locale, "causeLabel").selectOption("sterilisation");
      await expectList(page, locale, ["oyen-sterilisation", "max-sterilisation"]);
      expect(await overflow(page)).toEqual({ scroll: 0, outside: [] });
      await search(page, locale).fill("zebra");
      await expectList(page, locale, []);
      expect(await overflow(page)).toEqual({ scroll: 0, outside: [] });
      if (locale === "en" && mode.name === "standard") await proof(page, "k5-320", search(page, locale));
    });
  }
}

/** The focused element has a visible outline. */
async function expectVisibleFocus(locator: Locator) {
  await expect(locator).toBeFocused();
  const outline = await locator.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  });
  expect(outline.style).not.toBe("none");
  expect(outline.width).toBeGreaterThanOrEqual(2);
}

for (const width of widths) {
  test(`K5 /ms at ${width} CSS px works with the keyboard only`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ms");
    // The skip link, then the search field is the first control of the main content.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expectVisibleFocus(search(page, "ms"));
    await page.keyboard.type("pemandulan");
    await expectList(page, "ms", ["oyen-sterilisation", "max-sterilisation"]);

    await page.keyboard.press("Tab");
    await expectVisibleFocus(select(page, "ms", "speciesLabel"));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(select(page, "ms", "speciesLabel")).toHaveValue("dog");
    await expectList(page, "ms", ["max-sterilisation"]);

    await page.keyboard.press("Tab");
    await expectVisibleFocus(select(page, "ms", "locationLabel"));
    await page.keyboard.press("ArrowDown");
    await expect(select(page, "ms", "locationLabel")).toHaveValue("kuala-lumpur");
    await expectList(page, "ms", ["max-sterilisation"]);

    await page.keyboard.press("Tab");
    await expectVisibleFocus(select(page, "ms", "causeLabel"));
    await page.keyboard.press("ArrowDown");
    await expect(select(page, "ms", "causeLabel")).toHaveValue("medical");
    await expectList(page, "ms", []);

    await page.keyboard.press("Tab");
    const clear = page.getByRole("button", { name: messages("ms").Browse.clear });
    await expectVisibleFocus(clear);
    await proof(page, `k5-${width}`, search(page, "ms"));
    await page.keyboard.press("Enter");
    await expectList(page, "ms", allIds);
    await expectVisibleFocus(search(page, "ms"));

    // From the search field, Tab goes through the three selects to the first campaign link.
    for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
    const link = page.getByRole("link", { name: nameOf("milo-vaccines", "ms") });
    await expectVisibleFocus(link);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/ms/campaigns/milo-vaccines");
  });
}
