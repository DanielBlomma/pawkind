import { expect, test, type Page } from "@playwright/test";

/** Presses Tab and gives the name of the focused control and if it has a visible outline. */
async function tab(page: Page) {
  await page.keyboard.press("Tab");
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return null;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const label = element.id ? document.querySelector(`label[for="${element.id}"]`)?.textContent : null;
    return {
      name: label ?? element.textContent?.trim() ?? "",
      outline: style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 2,
      inView: rect.top >= 0 && rect.left >= 0 && rect.right <= window.innerWidth,
    };
  });
}

test("a keyboard user reaches each shell control in order, with a visible focus", async ({ page }) => {
  await page.goto("/en/help");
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
  ];
  const reached = [];
  for (let i = 0; i < expected.length; i++) {
    reached.push(await tab(page));
  }
  expect(reached.map((control) => control?.name)).toEqual(expected);
  for (const control of reached) {
    expect(control, control?.name).toMatchObject({ outline: true, inView: true });
  }
});

test("the skip link moves the focus to the main content", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  // The next Tab goes to the first control in the main content, not back to the header.
  await page.keyboard.press("Tab");
  const inMain = await page.evaluate(() => document.querySelector("main")?.contains(document.activeElement));
  expect(inMain).toBe(true);
});

test("each main navigation link opens its page and marks it as current", async ({ page }) => {
  await page.goto("/en");
  const nav = page.getByRole("navigation", { name: "Main" });
  const links = [
    ["For shelters", "/en/shelters"],
    ["For sponsors", "/en/sponsors"],
    ["Settings", "/en/settings"],
    ["Help", "/en/help"],
    ["Discover", "/en"],
  ] as const;
  for (const [name, path] of links) {
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL(path);
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(`${name} – PawKind demo`);
  }
});

test("the sponsor page in ms shows the category filter, the campaign checkboxes and the amount field, not the placeholder", async ({ page }) => {
  await page.goto("/ms/sponsors");
  await expect(page.getByRole("heading", { level: 1, name: "Taja kempen haiwan" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Jenis bantuan" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Vaksin untuk Milo" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Jumlah dalam RM" })).toBeVisible();
  await expect(page.getByText("Halaman ini belum siap.")).toHaveCount(0);
  await expect(page).toHaveTitle("Untuk penaja – Demo PawKind");
});

test("the language switch keeps the user on the same page", async ({ page }) => {
  await page.goto("/en/help");
  await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
  await expect(page).toHaveURL("/ms/help");
  await expect(page.locator("html")).toHaveAttribute("lang", "ms");
  await expect(page.getByRole("heading", { level: 1, name: "Bantuan" })).toBeVisible();

  await page.getByRole("navigation", { name: "Bahasa" }).getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL("/en/help");
  await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
});

test.describe("a browser in Malaysia with Malay as its language", () => {
  test.use({ locale: "ms-MY", timezoneId: "Asia/Kuala_Lumpur" });

  test("the English page stays English, also after a reload", async ({ page }) => {
    await page.goto("/en/help");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL("/en/help");
    await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
  });
});

test.describe("a browser in the United States with English as its language", () => {
  test.use({ locale: "en-US", timezoneId: "America/New_York" });

  test("the switch to Bahasa Melayu works and stays", async ({ page }) => {
    await page.goto("/en/settings");
    await page.getByRole("navigation", { name: "Language" }).getByRole("link", { name: "Bahasa Melayu" }).click();
    await expect(page).toHaveURL("/ms/settings");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Tetapan" })).toBeVisible();
  });
});
