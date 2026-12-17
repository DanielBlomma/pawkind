import { expect, test, type Page } from "@playwright/test";

import { pages, saveReceipt, saveSettings, settingModes } from "./pages";

const labels = ["High contrast", "Larger text", "Simplified view", "Reduced motion"] as const;

/** What a user sees of each setting: the page colour, the text size, the menu direction and the motion state. */
function look(page: Page) {
  return page.evaluate(() => {
    const menu = document.querySelector(".shell-nav .shell-list");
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

test("each setting changes the page at once and stays after a reload and a language change", async ({ page }) => {
  await page.goto("/en/settings");
  expect(await look(page)).toEqual(standardLook);

  const changes = [
    ["High contrast", { background: "rgb(255, 255, 255)" }],
    ["Larger text", { fontSize: "20px" }],
    ["Simplified view", { menu: "column" }],
    ["Reduced motion", { motion: "reduce" }],
  ] as const;
  let expected: Record<string, unknown> = { ...standardLook };
  for (const [label, change] of changes) {
    const checkbox = page.getByRole("checkbox", { name: label });
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();
    expected = { ...expected, ...change };
    expect(await look(page), label).toEqual(expected);
  }
  expect(expected).toEqual(allOnLook);

  await page.reload();
  expect(await look(page)).toEqual(allOnLook);
  for (const label of labels) await expect(page.getByRole("checkbox", { name: label })).toBeChecked();
  await expect(page.getByRole("banner").getByRole("combobox", { name: "Theme" })).toHaveValue("high-contrast");

  // The language is not a setting: the settings stay in the other language.
  await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
  await expect(page).toHaveURL("/ms/settings");
  expect(await look(page)).toEqual(allOnLook);
  await expect(page.getByRole("checkbox", { name: "Paparan ringkas" })).toBeChecked();

  // A link of the main navigation keeps the settings.
  await page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: "Bantuan" }).click();
  await expect(page).toHaveURL("/ms/help");
  expect(await look(page)).toEqual(allOnLook);
  await page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: "Tetapan" }).click();
  await expect(page).toHaveURL("/ms/settings");

  for (const label of ["Kontras tinggi", "Teks lebih besar", "Paparan ringkas", "Kurangkan gerakan"]) {
    await page.getByRole("checkbox", { name: label }).uncheck();
  }
  expect(await look(page)).toEqual(standardLook);
  await page.reload();
  expect(await look(page)).toEqual(standardLook);
});

test.describe("a device that asks for more contrast and reduced motion", () => {
  test.use({ contrast: "more", reducedMotion: "reduce" });

  test("the device preferences are the default, and a saved choice wins", async ({ page }) => {
    await page.goto("/en/settings");
    await expect(page.getByRole("checkbox", { name: "High contrast" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Reduced motion" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Larger text" })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Simplified view" })).not.toBeChecked();
    expect(await look(page)).toMatchObject({ background: "rgb(255, 255, 255)", motion: "reduce" });

    await page.getByRole("checkbox", { name: "High contrast" }).uncheck();
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "High contrast" })).not.toBeChecked();
    expect(await look(page)).toMatchObject({ background: "rgb(251, 248, 243)", motion: "reduce" });
  });
});

/** Adds an element with an animation and a transition, and gives their state. */
async function testAnimation(page: Page) {
  return page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent =
      "@keyframes pk-test-spin{to{transform:rotate(1turn)}}#pk-test-motion{animation:pk-test-spin 1s infinite;transition:opacity 1s}";
    const element = document.createElement("div");
    element.id = "pk-test-motion";
    document.head.append(style);
    document.body.append(element);
    const computed = getComputedStyle(element);
    return {
      animation: computed.animationName,
      transition: computed.transitionDuration,
      running: element.getAnimations().length,
    };
  });
}

test("without reduced motion, the test element moves", async ({ page }) => {
  await page.goto("/en/help");
  expect(await testAnimation(page)).toEqual({ animation: "pk-test-spin", transition: "1s", running: 1 });
});

test("the reduced motion setting stops each animation and transition", async ({ page }) => {
  await page.goto("/en/settings");
  await page.getByRole("checkbox", { name: "Reduced motion" }).check();
  await page.goto("/en/help");
  expect(await testAnimation(page)).toEqual({ animation: "none", transition: "0s", running: 0 });
});

test.describe("a device with prefers-reduced-motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the app shows no animation", async ({ page }) => {
    for (const path of pages) {
      await page.goto(`/en${path}`);
      expect(await testAnimation(page), path).toEqual({ animation: "none", transition: "0s", running: 0 });
    }
  });
});

test("a keyboard user reaches the shell and each setting in order, with a visible focus, and uses Space", async ({
  page,
}) => {
  await page.goto("/en/settings");
  const expected = [
    "Skip to main content",
    "PawKind",
    "English",
    "Bahasa Melayu",
    "Theme",
    "Discover",
    "For shelters",
    "For sponsors",
    "Settings",
    "Help",
    ...labels,
  ];
  const reached = [];
  for (let i = 0; i < expected.length; i++) {
    await page.keyboard.press("Tab");
    reached.push(
      await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        const label = element.closest("label") ?? (element.id ? document.querySelector(`label[for="${element.id}"]`) : null);
        return {
          name: (label ?? element).textContent?.trim(),
          outline: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
          inView: rect.top >= 0 && rect.bottom <= window.innerHeight && rect.left >= 0 && rect.right <= window.innerWidth,
        };
      }),
    );
  }
  expect(reached.map((control) => control.name)).toEqual(expected);
  for (const control of reached) expect(control, control.name).toMatchObject({ outline: true, inView: true });

  // The focus is on the last checkbox. Space switches it on and off.
  const motion = page.getByRole("checkbox", { name: "Reduced motion" });
  await expect(motion).toBeFocused();
  await page.keyboard.press("Space");
  await expect(motion).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  await page.keyboard.press("Space");
  await expect(motion).not.toBeChecked();
});

/** The visible controls and the visible text of a page, as a user can find and use them. */
function functions(page: Page) {
  return page.evaluate(() => {
    const controls = [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea")]
      .filter((element) => element.checkVisibility() && element.getBoundingClientRect().width > 0)
      .map((element) => {
        const label = element.closest("label") ?? (element.id ? document.querySelector(`label[for="${element.id}"]`) : null);
        return `${element.tagName} ${(label ?? element).textContent?.trim()}`;
      });
    return { controls, text: document.body.innerText };
  });
}

test.describe("the simplified view", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const locale of ["en", "ms"]) {
    for (const path of pages) {
      test(`/${locale}${path} keeps all controls and all text of the standard view`, async ({ page }) => {
        await saveReceipt(page);
        await page.goto(`/${locale}${path}`);
        // The receipt page shows its content after the browser reads the storage.
        await expect(page.locator("main h1")).toBeVisible();
        const standard = await functions(page);
        expect(standard.controls.length).toBeGreaterThan(9);

        await page.evaluate(() => localStorage.setItem("pawkind-view", "simple"));
        await page.reload();
        await expect(page.locator("html")).toHaveAttribute("data-view", "simple");
        await expect(page.locator("main h1")).toBeVisible();
        expect(await functions(page)).toEqual(standard);
      });
    }
  }
});

test("the simplified view keeps the simulated donation of the Discover page", async ({ page }) => {
  await saveSettings(page, settingModes[1].storage);
  await page.goto("/en");
  await page.getByRole("radio", { name: /RM\s50/ }).check();
  await page.getByRole("button", { name: /Donate RM\s50/ }).click();
  await expect(page.getByText(/You chose RM\s50 for Milo/)).toBeVisible();
});
