import { expect, test } from "@playwright/test";

import { labels } from "./look";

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
    "Donate",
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
