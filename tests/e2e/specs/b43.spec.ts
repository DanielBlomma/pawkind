import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

import { locales, saveReceipt } from "./pages";

type Locale = (typeof locales)[number];

// The receipt of saveReceipt: SIM-PAGE-TEST, RM 20. The shared values must not contain them.
const receiptPath = (locale: Locale) => `/${locale}/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST`;
const privateData = /SIM-|RM|\b20\b/;

/** The texts that the donor must see, as literal strings. */
const text = {
  en: {
    share: "Share",
    copy: "Copy link",
    copied: "Link copied.",
    byHand: "Copy the link by hand:",
    links: ["Share on WhatsApp", "Share on Facebook", "Share on X"],
    shareText: "Please support Vaccines for Milo on PawKind.",
  },
  ms: {
    share: "Kongsi",
    copy: "Salin pautan",
    copied: "Pautan disalin.",
    byHand: "Salin pautan ini sendiri:",
    links: ["Kongsi di WhatsApp", "Kongsi di Facebook", "Kongsi di X"],
    shareText: "Sila sokong Vaksin untuk Milo di PawKind.",
  },
} as const;

/** Presses Tab until the target has the focus. Only the keyboard moves the focus. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab did not reach ${target}`);
}

/** A Web Share API that keeps the shared data in window.shared, or rejects with the given error name. */
async function stubShare(page: Page, errorName?: string) {
  await page.addInitScript((name) => {
    const target = window as unknown as { shared: ShareData[] };
    target.shared = [];
    navigator.share = async (data?: ShareData) => {
      target.shared.push(data ?? {});
      if (name) throw new DOMException("stub", name);
    };
    navigator.canShare = () => true;
  }, errorName);
}

const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared);
const shareBox = (page: Page) => page.locator(".donate-share");
const campaignUrl = (page: Page, locale: Locale) => new URL(`/${locale}/campaigns/milo-vaccines`, page.url()).href;

async function openReceipt(page: Page, locale: Locale) {
  await saveReceipt(page);
  await page.goto(receiptPath(locale));
  await expect(page.locator("main h1")).toBeVisible();
}

test.describe("K1: with the Web Share API, Share opens the native share sheet with a text and the campaign link", () => {
  for (const locale of locales) {
    test(`/${locale} the keyboard opens the share sheet with the text and the link in ${locale}`, async ({ page }) => {
      await stubShare(page);
      await openReceipt(page, locale);
      const t = text[locale];
      await expect(shareBox(page).getByRole("button", { name: t.copy })).toHaveCount(0);
      await expect(shareBox(page).getByRole("link")).toHaveCount(0);
      await tabTo(page, shareBox(page).getByRole("button", { name: t.share }));
      await page.keyboard.press("Enter");
      await expect.poll(() => shared(page)).toEqual([{ text: t.shareText, url: campaignUrl(page, locale) }]);
      expect(JSON.stringify(await shared(page))).not.toMatch(privateData);
    });
  }

  test("when the donor closes the share sheet, the app shows no error", async ({ page }) => {
    await stubShare(page, "AbortError");
    await openReceipt(page, "en");
    await shareBox(page).getByRole("button", { name: "Share" }).click();
    await expect.poll(async () => (await shared(page)).length).toBe(1);
    // The route announcer of Next.js is an alert outside main, so the check is in main.
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
    await expect(shareBox(page)).toHaveText("Ask your friends to support Vaccines for Milo.Share");
  });
});

test.describe("K2: without the Web Share API, the donor gets Copy link and links for WhatsApp, Facebook and X", () => {
  for (const locale of locales) {
    test(`/${locale} Copy link copies the campaign link, and the status says it`, async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await openReceipt(page, locale);
      expect(await page.evaluate(() => typeof navigator.share)).toBe("undefined");
      const t = text[locale];
      const status = shareBox(page).getByRole("status");
      await expect(status).toHaveText("");
      await tabTo(page, shareBox(page).getByRole("button", { name: t.copy }));
      await page.keyboard.press("Enter");
      await expect(status).toHaveText(t.copied);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(campaignUrl(page, locale));
    });

    test(`/${locale} the links are plain links to WhatsApp, Facebook and X with the text and the link`, async ({ page }) => {
      await openReceipt(page, locale);
      const t = text[locale];
      const url = campaignUrl(page, locale);
      const links = shareBox(page).getByRole("link");
      await expect(links).toHaveText([...t.links]);
      const hrefs = await links.evaluateAll((elements) => elements.map((a) => a.getAttribute("href")!));
      expect(hrefs).toEqual([
        `https://wa.me/?text=${encodeURIComponent(`${t.shareText} ${url}`)}`,
        `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
        `https://x.com/intent/post?text=${encodeURIComponent(t.shareText)}&url=${encodeURIComponent(url)}`,
      ]);
      for (const href of hrefs) expect(decodeURIComponent(href)).not.toMatch(privateData);
      for (const name of t.links) await tabTo(page, shareBox(page).getByRole("link", { name }));
    });
  }

  test("when the browser blocks the clipboard, the status shows the link to copy by hand", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.reject(new DOMException("stub", "NotAllowedError"));
    });
    await openReceipt(page, "en");
    await tabTo(page, shareBox(page).getByRole("button", { name: "Copy link" }));
    await page.keyboard.press("Enter");
    const status = shareBox(page).getByRole("status");
    await expect(status).toHaveText(`Copy the link by hand: ${campaignUrl(page, "en")}`);
    await expect(status.locator(".donate-share-url")).toBeVisible();
  });
});

test("K3 and K4: from Confirm to Share, the page makes no request to another host and loads no social network script", async ({ page }) => {
  const hosts = new Set<string>();
  page.on("request", (request) => hosts.add(new URL(request.url()).host));
  await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=20");
  await page.getByRole("button", { name: "Confirm simulated donation" }).click();
  await expect(page).toHaveURL(/\/donate\/receipt\?ref=SIM-/);
  await expect(shareBox(page).getByRole("link")).toHaveCount(3);
  await page.waitForLoadState("networkidle");
  expect([...hosts]).toEqual([new URL(page.url()).host]);
  const external = await page.locator("script[src], img[src], iframe[src], link[href]").evaluateAll((elements) =>
    elements.map((e) => e.getAttribute("src") ?? e.getAttribute("href")!).filter((src) => /^(https?:)?\/\//.test(src)),
  );
  expect(external).toEqual([]);
  for (const href of await shareBox(page).getByRole("link").evaluateAll((all) => all.map((a) => a.getAttribute("href")!))) {
    expect(decodeURIComponent(href)).not.toMatch(/SIM-|RM/);
  }
});

test.describe("K5: the share controls are 44x44 CSS px or more, and the page has no horizontal scroll", () => {
  for (const width of [320, 390]) {
    for (const locale of locales) {
      test(`/${locale} at ${width} CSS px, with and without the Web Share API`, async ({ page, browser }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.addInitScript(() => {
          navigator.clipboard.writeText = () => Promise.reject(new DOMException("stub", "NotAllowedError"));
        });
        await openReceipt(page, locale);
        const t = text[locale];
        await shareBox(page).getByRole("button", { name: t.copy }).click();
        await expect(shareBox(page).getByRole("status")).toContainText(t.byHand);
        const controls = [shareBox(page).getByRole("button", { name: t.copy }), ...t.links.map((name) => shareBox(page).getByRole("link", { name }))];

        const nativePage = await browser.newPage({ viewport: { width, height: 800 } });
        await stubShare(nativePage);
        await openReceipt(nativePage, locale);
        controls.push(shareBox(nativePage).getByRole("button", { name: t.share }));

        for (const control of controls) {
          const box = await control.boundingBox();
          expect(box?.width, `${control}`).toBeGreaterThanOrEqual(44);
          expect(box?.height, `${control}`).toBeGreaterThanOrEqual(44);
        }
        for (const p of [page, nativePage]) {
          expect(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
        }
        await nativePage.close();
      });
    }
  }
});

test.describe("K6: axe finds no critical or serious issue on the receipt with the Share action, in each theme", () => {
  const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
  // The receipt with Copy link and the links is in the shared axe check (pages.ts). These are the other two states.
  const states = [
    { name: "with the Web Share API", setup: (page: Page) => stubShare(page), act: async () => {} },
    {
      name: "after a blocked copy",
      setup: (page: Page) =>
        page.addInitScript(() => {
          navigator.clipboard.writeText = () => Promise.reject(new DOMException("stub", "NotAllowedError"));
        }),
      act: async (page: Page, locale: Locale) => {
        await shareBox(page).getByRole("button", { name: text[locale].copy }).click();
        await expect(shareBox(page).getByRole("status")).toContainText(text[locale].byHand);
      },
    },
  ];
  for (const state of states) {
    for (const locale of locales) {
      test(`/${locale} ${state.name}`, async ({ page }) => {
        await state.setup(page);
        await openReceipt(page, locale);
        await state.act(page, locale);
        const select = page.getByRole("banner").getByRole("combobox");
        const themes = await select.locator("option").evaluateAll((options) => options.map((o) => (o as HTMLOptionElement).value));
        expect(themes.length).toBeGreaterThan(1);
        for (const theme of themes) {
          await select.selectOption(theme);
          const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
          const issues = results.violations
            .filter((v) => v.impact === "critical" || v.impact === "serious")
            .map((v) => ({ id: v.id, targets: v.nodes.map((node) => node.target.join(" ")) }));
          expect(issues, `theme ${theme}`).toEqual([]);
        }
      });
    }
  }
});
