/**
 * B-6: the accessibility settings, as a user uses them in the running app.
 * The file is self-contained, so it can also run against the code before the settings existed.
 * Set PROOF_DIR to save the screenshots of the proof.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";

/** Each test fails on a console error or a page error. */
const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await use(errors);
      expect(errors, "console and page errors").toEqual([]);
    },
    { auto: true },
  ],
});

const keys = ["pawkind-theme", "pawkind-text-size", "pawkind-view", "pawkind-motion"];
const allOn = {
  "pawkind-theme": "high-contrast",
  "pawkind-text-size": "large",
  "pawkind-view": "simple",
  "pawkind-motion": "reduce",
};
const allOnAttributes = { theme: "high-contrast", textSize: "large", view: "simple", motion: "reduce" };
const pages = ["", "/shelters", "/sponsors", "/settings", "/help"];
const labels = {
  en: ["High contrast", "Larger text", "Simplified view", "Reduced motion"],
  ms: ["Kontras tinggi", "Teks lebih besar", "Paparan ringkas", "Kurangkan gerakan"],
};
const widths = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
];

async function shot(page: Page, name: string, fullPage = true) {
  if (process.env.PROOF_DIR) await page.screenshot({ path: `${process.env.PROOF_DIR}/${name}.png`, fullPage });
}

/** What a user sees of each setting: the page colour, the text size, the menu direction and the motion state. */
function look(page: Page) {
  return page.evaluate(() => {
    const menu = document.querySelector("header > nav ul");
    return {
      background: getComputedStyle(document.body).backgroundColor,
      fontSize: getComputedStyle(document.documentElement).fontSize,
      menu: menu ? getComputedStyle(menu).flexDirection : null,
      motion: document.documentElement.dataset.motion ?? null,
    };
  });
}

const standardLook = { background: "rgb(251, 248, 243)", fontSize: "16px", menu: "row", motion: null };
const allOnLook = { background: "rgb(255, 255, 255)", fontSize: "20px", menu: "column", motion: "reduce" };

function attributes(page: Page) {
  return page.evaluate(() => ({ ...document.documentElement.dataset }));
}

for (const viewport of widths) {
  test.describe(`${viewport.width} CSS px`, () => {
    test.use({ viewport });

    test("K1: each setting changes the page at once and stays after a reload", async ({ page }) => {
      await page.goto("/en/settings");
      expect(await look(page)).toEqual(standardLook);
      const changes = [
        ["High contrast", { background: "rgb(255, 255, 255)" }, "contrast"],
        ["Larger text", { fontSize: "20px" }, "larger-text"],
        ["Simplified view", { menu: "column" }, "simplified"],
        ["Reduced motion", { motion: "reduce" }, "reduced-motion"],
      ] as const;
      let expected: Record<string, unknown> = { ...standardLook };
      for (const [label, change, name] of changes) {
        const checkbox = page.getByRole("checkbox", { name: label });
        await expect(checkbox).not.toBeChecked();
        await checkbox.check();
        // At once: no reload and no wait.
        expected = { ...expected, ...change };
        expect(await look(page), label).toEqual(expected);
        await shot(page, `k1-${name}-${viewport.width}`);
      }

      await page.reload();
      expect(await look(page)).toEqual(allOnLook);
      for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).toBeChecked();
      await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("high-contrast");
      await shot(page, `k1-${viewport.width}`);

      // The settings stay on the other pages too.
      await page.goto("/en/help");
      expect(await look(page)).toEqual(allOnLook);

      await page.goto("/en/settings");
      for (const label of labels.en) await page.getByRole("checkbox", { name: label }).uncheck();
      expect(await look(page)).toEqual(standardLook);
      await page.reload();
      expect(await look(page)).toEqual(standardLook);
      for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).not.toBeChecked();
    });

    test.describe("a device with prefers-reduced-motion", () => {
      test.use({ reducedMotion: "reduce" });

      test("K2: the app shows no animation and the setting shows the device choice", async ({ page }) => {
        await page.goto("/en/settings");
        await expect(page.getByRole("checkbox", { name: "Reduced motion" })).toBeChecked();
        expect((await attributes(page)).motion).toBe("reduce");
        await shot(page, `k2-${viewport.width}`);

        for (const locale of ["en", "ms"]) {
          for (const path of pages) {
            await page.goto(`/${locale}${path}`);
            expect(await motionOnPage(page), `/${locale}${path}`).toEqual({ moving: [], animations: 0, scroll: "auto" });
            expect(await testAnimation(page), `/${locale}${path}`).toEqual({ animation: "none", transition: "0s", running: 0 });
          }
        }
      });
    });
  });
}

/** Each element (also ::before and ::after) with an animation or a transition, and the running animations. */
function motionOnPage(page: Page) {
  return page.evaluate(() => {
    const moving: string[] = [];
    for (const element of document.querySelectorAll("*")) {
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        const durations = style.transitionDuration.split(",").map((value) => parseFloat(value));
        if (style.animationName !== "none" || durations.some((value) => value > 0)) {
          moving.push(`${element.tagName}${pseudo ?? ""} ${style.animationName} ${style.transitionDuration}`);
        }
      }
    }
    return {
      moving,
      animations: document.getAnimations().length,
      scroll: getComputedStyle(document.documentElement).scrollBehavior,
    };
  });
}

/** Adds an element with an animation and a transition, and gives their state. */
function testAnimation(page: Page) {
  return page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent =
      "@keyframes b6-spin{to{transform:rotate(1turn)}}#b6-motion{animation:b6-spin 1s infinite;transition:opacity 1s}";
    const element = document.createElement("div");
    element.id = "b6-motion";
    document.head.append(style);
    document.body.append(element);
    const computed = getComputedStyle(element);
    const result = {
      animation: computed.animationName,
      transition: computed.transitionDuration,
      running: element.getAnimations().length,
    };
    element.remove();
    style.remove();
    return result;
  });
}

test("K2: without the device choice, the Reduced motion setting stops the animations", async ({ page }) => {
  await page.goto("/en/help");
  expect(await testAnimation(page)).toEqual({ animation: "b6-spin", transition: "1s", running: 1 });
  await page.goto("/en/settings");
  await expect(page.getByRole("checkbox", { name: "Reduced motion" })).not.toBeChecked();
  await page.getByRole("checkbox", { name: "Reduced motion" }).check();
  expect(await testAnimation(page)).toEqual({ animation: "none", transition: "0s", running: 0 });
  await page.goto("/en/help");
  expect(await motionOnPage(page)).toEqual({ moving: [], animations: 0, scroll: "auto" });
});

test.describe("K1 edge cases", () => {
  test("an invalid saved value does not break the page, and the settings still work", async ({ page }) => {
    await page.goto("/en/settings");
    for (const value of ["purple", "", "null", "undefined", '{"on":true}', "x".repeat(5000)]) {
      await page.evaluate(
        ([names, saved]) => {
          for (const key of names as string[]) localStorage.setItem(key, saved as string);
        },
        [keys, value] as const,
      );
      await page.reload();
      await expect(page.getByRole("heading", { level: 1, name: "Accessibility settings" })).toBeVisible();
      expect(await attributes(page), value.slice(0, 20)).toEqual({});
      for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).not.toBeChecked();
      await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("default");
      await page.getByRole("checkbox", { name: "Larger text" }).check();
      expect((await look(page)).fontSize, value.slice(0, 20)).toBe("20px");
    }
  });

  test.describe("a device that asks for more contrast", () => {
    test.use({ contrast: "more" });

    test("an invalid saved value gives the device choice", async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("pawkind-theme", "purple"));
      await page.goto("/en/settings");
      await expect(page.getByRole("checkbox", { name: "High contrast" })).toBeChecked();
      expect((await look(page)).background).toBe("rgb(255, 255, 255)");
    });
  });

  test("a browser that blocks localStorage still gets each setting on the page", async ({ page }) => {
    await page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException("blocked", "SecurityError");
      };
      Storage.prototype.getItem = blocked;
      Storage.prototype.setItem = blocked;
    });
    await page.goto("/en/settings");
    for (const label of labels.en) await expect(page.getByRole("checkbox", { name: label })).not.toBeChecked();
    for (const label of labels.en) await page.getByRole("checkbox", { name: label }).check();
    expect(await look(page)).toEqual(allOnLook);
    await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("high-contrast");
  });

  test("the browser keeps only the four choices, no category, and sends nothing", async ({ page, context }) => {
    await page.goto("/en/settings");
    await page.waitForLoadState("networkidle");
    const requests: string[] = [];
    page.on("request", (request) => requests.push(`${request.method()} ${request.url()}`));
    for (const label of labels.en) await page.getByRole("checkbox", { name: label }).check();
    await page.getByRole("banner").getByRole("combobox", { name: "Theme" }).selectOption("default");
    await page.getByRole("banner").getByRole("combobox", { name: "Theme" }).selectOption("high-contrast");
    await page.waitForTimeout(500);
    expect(requests).toEqual([]);

    const stored = await page.evaluate(() => ({ ...localStorage }));
    expect(stored).toEqual(allOn);
    const everything = JSON.stringify([stored, await context.cookies()]);
    expect(everything).not.toMatch(/disab|impair|blind|deaf|elder|senior|\bage\b|national|vision|hearing/i);
    for (const cookie of await context.cookies()) {
      expect(cookie.name, "a cookie holds no setting").not.toMatch(/pawkind/);
      expect(Object.values(allOn)).not.toContain(cookie.value);
    }
  });

  test("larger text keeps each heading word on one line at each phone width from 320 to 480 CSS px", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("pawkind-text-size", "large"));
    const broken: string[] = [];
    for (const locale of ["en", "ms"]) {
      for (const path of pages) {
        await page.setViewportSize({ width: 480, height: 800 });
        await page.goto(`/${locale}${path}`);
        expect((await attributes(page)).textSize).toBe("large");
        for (let width = 320; width <= 480; width += 5) {
          await page.setViewportSize({ width, height: 800 });
          // overflow-wrap breaks a long word without a hyphen. Each word must fit on one line of its heading.
          const words = await page.locator("h1, h2").evaluateAll((headings) =>
            headings.flatMap((heading) =>
              (heading.textContent ?? "").split(/\s+/).filter((word) => {
                const probe = document.createElement("span");
                probe.style.whiteSpace = "nowrap";
                probe.textContent = word;
                heading.append(probe);
                const tooWide = probe.getBoundingClientRect().width > heading.clientWidth + 0.5;
                probe.remove();
                return tooWide;
              }),
            ),
          );
          for (const word of words) broken.push(`/${locale}${path} at ${width} CSS px: ${word}`);
        }
      }
    }
    expect(broken).toEqual([]);
  });

  for (const region of [
    { locale: "sv-SE", timezoneId: "Europe/Stockholm" },
    { locale: "en-US", timezoneId: "America/New_York" },
  ]) {
    test.describe(`a browser in ${region.locale}`, () => {
      test.use(region);

      test("the Malay settings page stays Malay after a change and a reload", async ({ page }) => {
        await page.goto("/ms/settings");
        await page.getByRole("checkbox", { name: "Teks lebih besar" }).check();
        await page.reload();
        await expect(page).toHaveURL("/ms/settings");
        await expect(page.locator("html")).toHaveAttribute("lang", "ms");
        await expect(page.getByRole("heading", { level: 1, name: "Tetapan kebolehcapaian" })).toBeVisible();
        await expect(page.getByRole("checkbox", { name: "Teks lebih besar" })).toBeChecked();
        await page.getByRole("navigation", { name: "Bahasa" }).getByRole("link", { name: "English" }).click();
        await expect(page).toHaveURL("/en/settings");
        await expect(page.getByRole("checkbox", { name: "Larger text" })).toBeChecked();
      });
    });
  }
});

/** Presses Tab and gives the focused control: its name, its outline, its place and the contrast of the outline. */
async function tab(page: Page) {
  await page.keyboard.press("Tab");
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const label = element.closest("label") ?? (element.id ? document.querySelector(`label[for="${element.id}"]`) : null);
    const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const luminance = (value: string) => {
      const [r, g, b] = rgb(value).map((c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const a = luminance(style.outlineColor);
    const b = luminance(getComputedStyle(document.body).backgroundColor);
    return {
      name: (label ?? element).textContent?.trim() ?? "",
      outline: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
      contrast: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100,
      inView: rect.top >= 0 && rect.bottom <= window.innerHeight && rect.left >= 0 && rect.right <= window.innerWidth,
      rect: { top: rect.top + scrollY, bottom: rect.bottom + scrollY, left: rect.left, right: rect.right },
    };
  });
}

const shellOrder = {
  en: ["Skip to main content", "PawKind", "English", "Bahasa Melayu", "Theme", "Discover", "For shelters", "For sponsors", "Settings", "Help"],
  ms: ["Langkau ke kandungan utama", "PawKind", "English", "Bahasa Melayu", "Tema", "Teroka", "Untuk pusat perlindungan", "Untuk penaja", "Tetapan", "Bantuan"],
};

for (const viewport of widths) {
  for (const mode of [
    { name: "standard", storage: {} },
    { name: "all settings on", storage: allOn },
  ]) {
    test.describe(`K3 ${viewport.width} CSS px, ${mode.name}`, () => {
      test.use({ viewport });

      for (const locale of ["en", "ms"] as const) {
        test(`/${locale}/settings: each control in a logical order with a visible focus`, async ({ page }) => {
          await page.addInitScript((values) => {
            for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
          }, mode.storage);
          await page.goto(`/${locale}/settings`);
          const expected = [...shellOrder[locale], ...labels[locale]];
          const reached = [];
          for (let i = 0; i < expected.length; i++) {
            reached.push(await tab(page));
            if (locale === "en" && i === expected.length - 2) {
              await shot(page, `k3-${mode.name === "standard" ? "" : "all-on-"}${viewport.width}`, false);
            }
          }
          expect(reached.map((control) => control.name)).toEqual(expected);
          for (const control of reached) {
            expect(control, control.name).toMatchObject({ outline: true, inView: true });
            expect(control.contrast, `${control.name}: outline contrast`).toBeGreaterThanOrEqual(3);
          }
          // The visual order is the focus order: each control is in a later row, or to the right in the same row.
          // The skip link is over the header while it has the focus, so the check starts at the brand link.
          for (let i = 2; i < reached.length; i++) {
            const before = reached[i - 1].rect;
            const now = reached[i].rect;
            const sameRow = now.top < before.bottom && now.bottom > before.top;
            expect(sameRow ? now.left >= before.right - 1 : now.top >= before.bottom - 1, `${reached[i - 1].name} → ${reached[i].name}`).toBe(true);
          }
        });
      }

      test("/en/settings: the keyboard uses each kind of control", async ({ page }) => {
        await page.addInitScript((values) => {
          for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
        }, mode.storage);
        await page.goto("/en/settings");
        const on = mode.name === "standard" ? {} : allOnAttributes;
        expect(await attributes(page)).toEqual(on);

        // Each checkbox: Space switches it, and the page changes at once.
        for (const [index, label] of labels.en.entries()) {
          const checkbox = page.getByRole("checkbox", { name: label });
          await checkbox.focus();
          const before = await checkbox.isChecked();
          await page.keyboard.press("Space");
          await expect(checkbox).toBeChecked({ checked: !before });
          const name = ["theme", "textSize", "view", "motion"][index];
          expect(Boolean((await attributes(page))[name]), label).toBe(!before);
          await page.keyboard.press("Space");
          await expect(checkbox).toBeChecked({ checked: before });
        }
        expect(await attributes(page)).toEqual(on);

        // The theme select: the arrow keys change the theme.
        const theme = page.getByRole("banner").getByRole("combobox", { name: "Theme" });
        await theme.focus();
        const first = await theme.inputValue();
        await page.keyboard.press(first === "default" ? "ArrowDown" : "ArrowUp");
        await expect(theme).not.toHaveValue(first);
        await expect(page.getByRole("checkbox", { name: "High contrast" })).toBeChecked({ checked: first === "default" });

        // The skip link and a language link with Enter.
        await page.goto("/en/settings");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Enter");
        await expect(page.getByRole("main")).toBeFocused();
        await page.getByRole("link", { name: "Bahasa Melayu" }).focus();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL("/ms/settings");
        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: "Langkau ke kandungan utama" })).toBeFocused();
      });
    });
  }
}

test("K3: the skip link is the first focus on each page, in en and ms", async ({ page }) => {
  for (const locale of ["en", "ms"] as const) {
    for (const path of pages) {
      await page.goto(`/${locale}${path}`);
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: shellOrder[locale][0] }), `/${locale}${path}`).toBeFocused();
      await expect(page.getByRole("link", { name: shellOrder[locale][0] })).toBeInViewport({ ratio: 1 });
    }
  }
});

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const mode of [
  { name: "standard", storage: {} },
  { name: "all settings on", storage: allOn },
]) {
  for (const locale of ["en", "ms"] as const) {
    for (const path of ["/settings", "/help"]) {
      test(`K4: /${locale}${path} has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
        await page.addInitScript((values) => {
          for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
        }, mode.storage);
        await page.goto(`/${locale}${path}`);
        // The page under test is the real page, not a placeholder.
        if (path === "/settings") {
          for (const label of labels[locale]) await expect(page.getByRole("checkbox", { name: label })).toBeVisible();
        } else {
          const title = locale === "en" ? "Accessibility settings" : "Tetapan kebolehcapaian";
          await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
        }
        const select = page.getByRole("banner").getByRole("combobox");
        const themes = await select.locator("option").evaluateAll((options) =>
          options.map((option) => (option as HTMLOptionElement).value),
        );
        expect(themes).toEqual(["default", "high-contrast"]);
        for (const theme of themes) {
          await select.selectOption(theme);
          expect((await attributes(page)).theme ?? "default").toBe(theme);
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

/** The faults of the reflow: horizontal scroll, elements outside the page, cut content and overlaps. */
function reflow(page: Page) {
  return page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const all = [...document.body.querySelectorAll<HTMLElement>("*")];
    const name = (element: Element) => element.outerHTML.slice(0, 60);
    const outside = all
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.left < -0.5 || rect.right > width + 0.5);
      })
      .map(name);
    // An element that cuts its content on one of the two axes. A visually hidden element of 1 px is not content.
    const cut = all
      .filter((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (rect.width <= 1 && rect.height <= 1) return false;
        const x = style.overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1;
        const y = style.overflowY !== "visible" && element.scrollHeight > element.clientHeight + 1;
        return x || y;
      })
      .map(name);
    // The boxes that a user reads or uses: each line of text and each control. The skip link without focus is
    // above the page, and the text of a select is in the select box.
    const boxes: { owner: Element; rect: DOMRect; text: string }[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim() || node.parentElement?.closest("select, script, style")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width > 0 && rect.bottom + scrollY > 0) boxes.push({ owner: node.parentElement!, rect, text: node.textContent.trim().slice(0, 30) });
      }
    }
    for (const control of document.querySelectorAll("input, select, textarea, button, img, svg")) {
      const rect = control.getBoundingClientRect();
      if (rect.width > 0 && rect.bottom + scrollY > 0) boxes.push({ owner: control, rect, text: control.outerHTML.slice(0, 30) });
    }
    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.owner === b.owner || a.owner.contains(b.owner) || b.owner.contains(a.owner)) continue;
        const x = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
        const y = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
        if (x > 1 && y > 1) overlaps.push(`${a.text} | ${b.text}`);
      }
    }
    return { scroll: document.documentElement.scrollWidth - width, outside, cut, overlaps };
  });
}

for (const viewport of [
  { name: "320", width: 320, height: 640, deviceScaleFactor: 1 },
  // A 1280x720 screen at 200% zoom: 640x360 CSS px with 2 device pixels for each CSS px.
  { name: "1280-zoom-200", width: 640, height: 360, deviceScaleFactor: 2 },
  { name: "390", width: 390, height: 844, deviceScaleFactor: 1 },
]) {
  test.describe(`K5 ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: viewport.deviceScaleFactor });

    for (const mode of [
      { name: "standard", storage: {} },
      { name: "all settings on", storage: allOn },
    ]) {
      for (const locale of ["en", "ms"] as const) {
        test(`/${locale} pages: no horizontal scroll, no cut content and no overlap (${mode.name})`, async ({ page }) => {
          await page.addInitScript((values) => {
            for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
          }, mode.storage);
          for (const path of pages) {
            await page.goto(`/${locale}${path}`);
            expect(await attributes(page)).toEqual(mode.name === "standard" ? {} : allOnAttributes);
            expect(await reflow(page), `/${locale}${path}`).toEqual({ scroll: 0, outside: [], cut: [], overlaps: [] });
            if (path === "/settings" && locale === "en" && mode.name !== "standard") {
              await shot(page, viewport.name === "1280-zoom-200" ? "k5-1280" : `k5-${viewport.name}`);
            }
          }
        });
      }
    }
  });
}

/** The visible controls and the visible text of a page, as a user can find and use them. */
function functions(page: Page) {
  return page.evaluate(() => {
    const controls = [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea")]
      .filter((element) => element.checkVisibility() && element.getBoundingClientRect().width > 0)
      .map((element) => {
        const label = element.closest("label") ?? (element.id ? document.querySelector(`label[for="${element.id}"]`) : null);
        return `${element.tagName} ${(label ?? element).textContent?.trim()}`;
      });
    return { controls, text: document.body.innerText.replace(/\s+/g, " ") };
  });
}

for (const viewport of widths) {
  test.describe(`K6 ${viewport.width} CSS px`, () => {
    test.use({ viewport });

    test("the simplified view keeps each control and text of each page", async ({ page }) => {
      const standard: Record<string, Awaited<ReturnType<typeof functions>>> = {};
      for (const locale of ["en", "ms"]) {
        for (const path of pages) {
          await page.goto(`/${locale}${path}`);
          standard[`/${locale}${path}`] = await functions(page);
        }
      }
      await page.goto("/en/settings");
      await page.getByRole("checkbox", { name: "Simplified view" }).check();
      expect((await attributes(page)).view).toBe("simple");
      expect((await look(page)).menu).toBe("column");
      await shot(page, `k6-${viewport.width}`);
      for (const [path, expected] of Object.entries(standard)) {
        await page.goto(path);
        expect((await attributes(page)).view).toBe("simple");
        expect(await functions(page), path).toEqual(expected);
      }
    });

    test("each core function works in the simplified view", async ({ page }) => {
      await page.goto("/en/settings");
      await page.getByRole("checkbox", { name: "Simplified view" }).check();

      // The skip link, after a new page load.
      await page.reload();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();

      // The theme select.
      const theme = page.getByRole("banner").getByRole("combobox", { name: "Theme" });
      await theme.selectOption("high-contrast");
      expect((await look(page)).background).toBe("rgb(255, 255, 255)");
      await theme.selectOption("default");
      expect((await look(page)).background).toBe("rgb(251, 248, 243)");

      // The other settings, on and off.
      for (const label of ["High contrast", "Larger text", "Reduced motion"]) {
        await page.getByRole("checkbox", { name: label }).check();
        await page.getByRole("checkbox", { name: label }).uncheck();
      }

      // The language switch keeps the page and the view.
      await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
      await expect(page).toHaveURL("/ms/settings");
      expect((await attributes(page)).view).toBe("simple");
      await page.getByRole("navigation", { name: "Bahasa" }).getByRole("link", { name: "English" }).click();
      await expect(page).toHaveURL("/en/settings");

      // Each link of the main navigation.
      const nav = page.getByRole("navigation", { name: "Main" });
      for (const [name, path] of [
        ["For shelters", "/en/shelters"],
        ["For sponsors", "/en/sponsors"],
        ["Help", "/en/help"],
        ["Discover", "/en"],
      ] as const) {
        await nav.getByRole("link", { name }).click();
        await expect(page).toHaveURL(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect((await attributes(page)).view).toBe("simple");
      }

      // The simulated donation on Discover.
      await page.getByRole("radio", { name: /RM\s50/ }).check();
      await page.getByRole("textbox", { name: /Message to the shelter/ }).fill("For Milo");
      await page.getByRole("checkbox", { name: "Do not show my name" }).check();
      await page.getByRole("button", { name: /Donate RM\s50/ }).click();
      await expect(page.getByText(/You chose RM\s50 for Milo/)).toBeVisible();
      await shot(page, `k6-discover-${viewport.width}`);

      // The user can switch the simplified view off again.
      await nav.getByRole("link", { name: "Settings" }).click();
      await page.getByRole("checkbox", { name: "Simplified view" }).uncheck();
      expect((await attributes(page)).view).toBeUndefined();
      expect((await look(page)).menu).toBe("row");
    });
  });
}
